import { Fragment, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Link, useRoute } from "wouter";
import { ArrowLeft } from "lucide-react";
import type { RsvpResponse } from "@shared/schema";
import { getEventKeys, JessicaGeldi, weddingEvents, type WeddingEventKey } from "@shared/JessicaGeldi";
import type { SiteSettings } from "@shared/siteSettings";
import { Skeleton } from "@/components/ui/skeleton";
import DressRestrictions from "@/components/DressRestrictions";
import { ArchFrame, DecoFrame, DrumIcon, GlassesIcon, LaceFrame, RingsIcon, WaxSeal } from "@/components/Stationery";
import { pageThemes } from "@/lib/eventThemes";

// Couverture : photo recadrée serré sur les visages
import heroMain from "../../images/hero-cover.jpeg";
// Soirée : photo aux roses rouges
import heroEvening from "../../images/hero-cover-soiree.jpeg";
import heroCustomary from "../../images/hero-cover-coutumier.jpeg";
import heroCivil from "../../images/hero-cover-civil.jpeg";
// Versions légères dédiées à l'invitation (vignettes N&B 360 px, fond du programme 720 px)
import gallery1 from "../../images/gallery-1-sm.jpeg";
import gallery2 from "../../images/gallery-2-sm.jpeg";
// Motifs des pagnes des deux familles (dress code du coutumier)
import pagneKalemba from "../../images/pagne-kalemba-mauve.jpeg";
import pagneKasenga from "../../images/pagne-kasenga-bleu.jpeg";
import gallery4 from "../../images/gallery-4-sm.jpeg";
import flowerStem from "../../images/pattern/flower-stem.png";
import peony from "../../images/pattern/peony.png";
import roseBud from "../../images/pattern/rose-bud.png";

type InvitationGuest = RsvpResponse & { invitationUrl: string };

const eventKeys = Object.keys(weddingEvents) as WeddingEventKey[];

/*
 * Une invitation par célébration : même faire-part, déclinée dans les couleurs du thème.
 * band = bandeaux pleins, paper = papier, wash = lavis d'aquarelle de la couverture.
 */
const inviteThemes: Record<WeddingEventKey, {
  band: string;
  bandInk: string;
  bandAccent: string;
  paper: string;
  ink: string;
  accent: string;
  soft: string;
  wash: [string, string];
  botanical: string;
  Icon: (props: { className?: string }) => JSX.Element;
}> = {
  customary: {
    band: "#18204c",
    bandInk: "#ffedcf",
    bandAccent: "#ffedcf",
    paper: "#ffedcf",
    ink: "#18204c",
    accent: "#18204c",
    soft: "#DCC18A",
    wash: ["#ffedcf", "#DCC18A"],
    botanical: flowerStem,
    Icon: DrumIcon,
  },
  civil: {
    band: "#58715b",
    bandInk: "#fbe8bd",
    bandAccent: "#fbe8bd",
    paper: "#fbe8bd",
    ink: "#58715b",
    accent: "#58715b",
    soft: "#E7BD7D",
    wash: ["#fbe8bd", "#E7BD7D"],
    botanical: peony,
    Icon: RingsIcon,
  },
  // Soirée : bordeaux et pêche du faire-part imprimé
  evening: {
    band: "#630213",
    bandInk: "#fee5c7",
    bandAccent: "#fee5c7",
    paper: "#fee5c7",
    ink: "#630213",
    accent: "#630213",
    soft: "#E9C9A2",
    wash: ["#fee5c7", "#E9C9A2"],
    botanical: roseBud,
    Icon: GlassesIcon,
  },
};

const tz = "Africa/Kinshasa";
const fmt = (date: Date, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("fr-FR", { timeZone: tz, ...options }).format(date);

function Botanical({ src, color, className = "", style }: { src: string; color: string; className?: string; style?: CSSProperties }) {
  return (
    <span
      aria-hidden
      className={`botanical pointer-events-none absolute block ${className}`}
      style={{ WebkitMaskImage: `url(${src})`, maskImage: `url(${src})`, backgroundColor: color, ...style }}
    />
  );
}

/* Mode PDF (?pdf=1, ouvert depuis l'admin) : rendu figé, sans animation, capturé en PDF. */
const PDF_MODE = typeof window !== "undefined" && new URLSearchParams(window.location.search).has("pdf");

/* Apparition douce au défilement, en CSS (sans bibliothèque d'animation : page plus légère sur mobile).
   Seul le contenu s'anime ; le fond de la section reste en place. */
function Panel({ children, className = "", style, id, divider = false, background }: { children: ReactNode; className?: string; style?: CSSProperties; id?: string; divider?: boolean; background?: ReactNode }) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(PDF_MODE);
  useEffect(() => {
    if (shown) return;
    const node = contentRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setShown(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [shown]);
  return (
    <section id={id} className={`relative overflow-hidden px-8 py-10 text-center sm:px-12 ${className}`} style={style}>
      {background}
      <div
        ref={contentRef}
        className={`transition-[opacity,transform] duration-700 ease-out motion-reduce:transition-none ${shown ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
      >
        {divider && <span aria-hidden className="mx-auto -mt-2 mb-8 block h-px w-12 bg-current opacity-20" />}
        {children}
      </div>
    </section>
  );
}

/* Polices des faire-part imprimés : Roboto Slab (textes et titres), Great Vibes (noms), Pinyon Script (phrase de fin). */
function Caps({ children, className = "", style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return <p className={`font-slab text-[11px] font-normal uppercase leading-5 tracking-[0.16em] ${className}`} style={style}>{children}</p>;
}

function Title({ children, className = "", style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  // Titres comme sur les cartes (« DRESS CODE », « CADEAUX ») : Roboto Slab demi-gras en capitales
  return <h2 className={`font-slab text-[1.4rem] font-semibold uppercase leading-tight tracking-[0.02em] ${className}`} style={style}>{children}</h2>;
}

function Rule({ color, className = "" }: { color: string; className?: string }) {
  return <span aria-hidden className={`mx-auto block h-px w-16 ${className}`} style={{ background: color }} />;
}

/*
 * Motif Kuba (velours de raphia, Kasaï) : losanges imbriqués, chevrons d'angle et point central.
 * Posé en fond très transparent sur les pages de l'invitation du coutumier.
 */
function kubaPattern(color: string, opacity: number) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56" viewBox="0 0 56 56"><g fill="none" stroke="${color}" stroke-opacity="${opacity}" stroke-width="1.2"><path d="M28 3 53 28 28 53 3 28Z"/><path d="M28 14 42 28 28 42 14 28Z"/><path d="M0 0 9 9M56 0 47 9M0 56 9 47M56 56 47 47"/><path d="M28 3v6M28 47v6M3 28h6M47 28h6"/></g><rect x="25.5" y="25.5" width="5" height="5" transform="rotate(45 28 28)" fill="${color}" fill-opacity="${opacity}"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") center top / 56px 56px repeat`;
}

/* Bande de cinq jours autour de la date, le jour J mis en avant */
function DayStrip({ date, accent, ink, paperInk }: { date: Date; accent: string; ink: string; paperInk: string }) {
  const day = Number(fmt(date, { day: "numeric" }));
  const month = Number(fmt(date, { month: "numeric" })) - 1;
  const year = Number(fmt(date, { year: "numeric" }));
  const days = Array.from({ length: 5 }, (_, i) => new Date(Date.UTC(year, month, day - 2 + i)).getUTCDate());
  return (
    <div className="mx-auto mt-5 flex items-center justify-center gap-2.5" style={{ color: ink }}>
      {days.map((n, i) =>
        i === 2 ? (
          <span key={n} className="grid h-[64px] w-[64px] place-items-center rounded-full font-slab text-[1.9rem] font-semibold" style={{ background: accent, color: paperInk }}>
            {n}
            <span className="sr-only"> : jour de la célébration</span>
          </span>
        ) : (
          <span key={n} className="grid h-11 w-11 place-items-center rounded-full font-slab text-[1.15rem] font-semibold" style={{ background: `${accent}1f` }}>{n}</span>
        ),
      )}
    </div>
  );
}

/* Médaillon sobre : double filet ovale, monogramme en serif */
function OvalMonogram({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 160 200" className="mx-auto h-40 w-auto" aria-hidden>
      <ellipse cx="80" cy="100" rx="74" ry="94" fill="none" stroke={color} strokeWidth="0.8" />
      <ellipse cx="80" cy="100" rx="68" ry="88" fill="none" stroke={color} strokeWidth="0.5" opacity="0.6" />
      <text x="80" y="118" textAnchor="middle" fontFamily="'Bodoni Moda', Didot, serif" fontSize="58" fill={color}>G&amp;J</text>
    </svg>
  );
}

function Countdown({ target, color }: { target: Date; color: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const diff = Math.max(0, target.getTime() - now);
  if (!diff) return null;
  const cells: [string, number][] = [
    ["Jours", Math.floor(diff / 86400000)],
    ["Heures", Math.floor(diff / 3600000) % 24],
    ["Min", Math.floor(diff / 60000) % 60],
    ["Sec", Math.floor(diff / 1000) % 60],
  ];
  return (
    <div className="mx-auto mt-6 grid max-w-xs grid-cols-4" aria-label="Compte à rebours">
      {cells.map(([label, value]) => (
        <div key={label}>
          <p className="font-slab text-[1.7rem] font-semibold tabular-nums">{String(value).padStart(2, "0")}</p>
          <p className="mt-0.5 font-slab text-[10px] uppercase tracking-[0.16em]" style={{ color }}>{label}</p>
        </div>
      ))}
    </div>
  );
}

/* Seule action de l'invitation : confirmer sa présence ou son absence (modifiable à tout moment). */
function PresenceConfirm({ guest, token, accent, ink, onAccent = "#fff" }: { guest: InvitationGuest; token: string; accent: string; ink: string; onAccent?: string }) {
  const { toast } = useToast();
  const [editing, setEditing] = useState(guest.status === "pending");
  const mutation = useMutation({
    mutationFn: async (status: "confirmed" | "declined") => {
      const response = await apiRequest("PATCH", `/api/invitation/${token}/status`, { status });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/invitation/${token}`] });
      setEditing(false);
    },
    onError: (error: Error) => toast({ title: "Réponse non enregistrée", description: error.message, variant: "destructive" }),
  });
  const answered = guest.status === "confirmed" || guest.status === "declined";

  if (answered && !editing) {
    return (
      <div aria-live="polite">
        <Title style={{ color: accent }}>{guest.status === "confirmed" ? "Merci !" : "Vous nous manquerez"}</Title>
        <p className="mx-auto mt-3 max-w-xs font-slab font-light text-lg leading-7">
          {guest.status === "confirmed" ? "Votre présence est confirmée. Nous avons hâte de vous retrouver." : "Votre absence est bien notée. Merci de nous avoir prévenus."}
        </p>
        <button type="button" onClick={() => setEditing(true)} className="mt-4 min-h-11 font-slab text-[11px] uppercase tracking-[0.18em] underline underline-offset-4" style={{ color: ink }}>
          Modifier ma réponse
        </button>
      </div>
    );
  }

  return (
    <div>
      <Title style={{ color: accent }}>Confirmer ma présence</Title>
      <p className="mx-auto mt-2 max-w-xs font-slab font-light text-lg leading-7">Merci de nous indiquer votre présence au plus tard le 20 janvier 2027. Nous compterons UNIQUEMENT les présences confirmées à cette date.</p>
      <div className="mx-auto mt-6 grid max-w-xs gap-2.5">
        {([
          ["confirmed", "Je serai là"],
          ["declined", "Je serai absent(e)"],
        ] as const).map(([status, label]) => {
          const active = guest.status === status;
          return (
            <button
              key={status}
              type="button"
              disabled={mutation.isPending}
              onClick={() => mutation.mutate(status)}
              className="min-h-12 border px-6 font-slab text-[11px] uppercase tracking-[0.18em] transition-opacity hover:opacity-85 disabled:opacity-50"
              style={status === "confirmed" || active ? { background: accent, borderColor: accent, color: onAccent } : { borderColor: `${ink}55`, color: ink }}
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ─── Page de transit : une carte par date ─── */
function DateCard({ token, eventKey }: { token: string; eventKey: WeddingEventKey }) {
  const event = weddingEvents[eventKey];
  const theme = inviteThemes[eventKey];
  const date = new Date(event.iso);
  return (
    <Link href={`/invitation/${token}/${eventKey}`} className="group block focus-visible:outline-none focus-visible:ring-2" style={{ color: theme.ink }}>
      <article className="relative overflow-hidden p-6 transition-transform duration-300 group-hover:-translate-y-1 group-active:scale-[0.99]" style={{ background: `radial-gradient(120% 90% at 20% 10%, ${theme.wash[0]}, ${theme.paper} 70%)` }}>
        <Botanical src={theme.botanical} color={theme.accent} className="-bottom-4 -right-6 h-32 w-24 opacity-40" />
        <p className="font-slab font-light text-5xl leading-none opacity-30" style={{ color: theme.accent }}>{fmt(date, { day: "2-digit" })}.{fmt(date, { month: "2-digit" })}</p>
        <p className="signature -mt-4 text-4xl">Save the Date</p>
        <p className="mt-3 font-slab text-[10px] uppercase tracking-[0.3em]">{event.label}</p>
        <p className="mt-1 font-slab text-[10px] uppercase tracking-[0.2em] opacity-60">{event.date}, {event.time}</p>
        <p className="mt-4 font-slab text-[10px] uppercase tracking-[0.3em]" style={{ color: theme.accent }}>Ouvrir l'invitation →</p>
      </article>
    </Link>
  );
}

function TransitPage({ guest, token, dates }: { guest: InvitationGuest; token: string; dates: WeddingEventKey[] }) {
  return (
    <main className="min-h-dvh bg-[#2b2522] px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-md">
        <div className="cream-band animate-fade-in px-7 py-12 text-center">
          <Caps className="opacity-60">Vos invitations</Caps>
          <p className="signature mt-5 text-6xl">Geldy &amp; Jessica</p>
          <p className="mt-8 font-slab font-light text-base opacity-70">À l'attention de</p>
          <p className="mt-1 font-slab font-light text-2xl">{guest.firstName} {guest.lastName}</p>
          <p className="mx-auto mt-5 max-w-sm text-base leading-7 opacity-75">
            Nous avons la joie de vous convier à {dates.length > 1 ? "plusieurs temps" : "un temps"} de notre mariage. Chaque célébration a son faire-part : ouvrez-les un à un.
          </p>
        </div>
        <div className="mt-4 space-y-4">
          {dates.map((key) => <DateCard key={key} token={token} eventKey={key} />)}
        </div>
      </div>
    </main>
  );
}

/* ─── Le faire-part d'une célébration ─── */
function InvitationPage({ guest, token, eventKey, settings, showBack }: { guest: InvitationGuest; token: string; eventKey: WeddingEventKey; settings: SiteSettings; showBack?: boolean }) {
  const event = weddingEvents[eventKey];
  const theme = inviteThemes[eventKey];
  const details = settings.events[eventKey];
  const program = settings.program.filter((item) => item.event === eventKey);
  const date = new Date(event.iso);
  const dd = fmt(date, { day: "2-digit" });
  const mm = fmt(date, { month: "2-digit" });
  const yy = fmt(date, { year: "2-digit" });
  const monthName = fmt(date, { month: "long" });
  const seats = guest.invitedCount || 1;
  const Icon = theme.Icon;
  const MedallionFrame = eventKey === "customary" ? ArchFrame : eventKey === "evening" ? DecoFrame : LaceFrame;
  const seal: [string, string, string] = pageThemes[eventKey].seal;

  const band: CSSProperties = { background: theme.band, color: theme.bandInk };
  const paper: CSSProperties = { background: theme.paper, color: theme.ink };
  // Teinte légère posée sur le papier (et non sur le fond sombre de la page).
  const tint: CSSProperties = { color: theme.ink, background: `radial-gradient(90% 60% at 50% 45%, #ffffff59, transparent 75%), ${theme.paper}` };
  const cardRef = useRef<HTMLElement>(null);
  const [pdfState, setPdfState] = useState<"idle" | "working" | "done" | "error">(PDF_MODE ? "working" : "idle");
  const invitationUrl = `${window.location.origin}/invitation/${token}/${eventKey}#confirmer`;
  const confirmLinkRef = useRef<HTMLAnchorElement>(null);

  // Arrivée depuis le PDF (#confirmer) : on amène directement à la réponse.
  useEffect(() => {
    if (PDF_MODE || window.location.hash !== "#confirmer") return;
    const id = window.setTimeout(() => document.getElementById("confirmer")?.scrollIntoView({ behavior: "smooth", block: "center" }), 400);
    return () => window.clearTimeout(id);
  }, []);

  /*
   * PDF vectoriel et léger : on passe par l'impression native du navigateur (« Enregistrer au format PDF »).
   * Le texte reste du texte (polices intégrées en sous-ensemble), les liens restent cliquables,
   * et la page prend la taille exacte du faire-part pour sortir en une seule page longue.
   */
  async function exportPdf() {
    const node = cardRef.current;
    if (!node) return;
    setPdfState("working");
    try {
      await document.fonts.ready;
      const width = Math.ceil(node.offsetWidth);
      const height = Math.ceil(node.offsetHeight);
      // Attendre que toutes les photos soient chargées avant d'imprimer
      await Promise.all(
        Array.from(node.querySelectorAll("img")).map((img) =>
          img.complete ? null : new Promise((resolve) => { img.addEventListener("load", resolve, { once: true }); img.addEventListener("error", resolve, { once: true }); }),
        ),
      );
      let style = document.getElementById("invitation-print-page") as HTMLStyleElement | null;
      if (!style) {
        style = document.createElement("style");
        style.id = "invitation-print-page";
        document.head.appendChild(style);
      }
      style.textContent = `@page { size: ${width}px ${height}px; margin: 0; }`;
      const previousTitle = document.title;
      // Nom proposé pour le fichier PDF
      document.title = `invitation-${event.slug}-${guest.firstName}-${guest.lastName}`.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-");
      window.print();
      document.title = previousTitle;
      setPdfState("done");
    } catch (error) {
      console.error("PDF", error);
      setPdfState("error");
    }
  }

  type Tone = { style: CSSProperties; ink: string; accent: string; onAccent: string };
  const strong: Tone = { style: band, ink: theme.bandInk, accent: theme.bandAccent, onAccent: theme.band };
  const light: Tone = { style: tint, ink: theme.ink, accent: theme.accent, onAccent: "#fff" };
  const programItems = eventKey === "civil" ? [{ time: "13H", title: "Mariage civil", text: "" }, { time: "15H", title: "Bénédiction nuptiale", text: "" }] : [{ time: event.time, title: event.label, text: "" }];

  /*
   * Rythme du faire-part (inspiré des invitations « billet ») : un billet fort en ouverture,
   * une longue zone claire, le programme en bloc fort, une zone claire, puis une carte forte pour signer.
   */
  const sections: { key: string; tone: "strong" | "light"; render: (t: Tone) => ReactNode; background?: ReactNode }[] = [
    {
      key: "opening",
      tone: "strong",
      render: (t) => (
        <div className={`relative flex ${PDF_MODE ? "min-h-[853px]" : "min-h-[100svh]"} flex-col justify-end overflow-hidden px-5 pb-12 text-white`}>
          <img src={eventKey === "evening" ? heroEvening : eventKey === "customary" ? heroCustomary : eventKey === "civil" ? heroCivil : heroMain} alt="Geldy et Jessica" {...{ fetchpriority: "high" }} className="absolute inset-0 h-full w-full object-cover object-top" />
          <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, transparent 35%, ${theme.band}55 60%, ${theme.band} 100%)` }} />
          <div className="relative text-center">
            <h1 className="font-normal" style={{ fontFamily: "'Great Vibes', cursive", fontSize: "clamp(3.6rem, 19vw, 6rem)", lineHeight: 0.95 }}>
              <span className="block text-left">Geldy</span>
              <span className="block whitespace-nowrap">&amp; Jessica</span>
            </h1>
            <p className="mt-5 font-slab text-[1.35rem] font-light italic">{event.date}</p>
            <div style={{ fontFamily: "'Roboto Slab', serif", fontWeight: 300 }} className="mt-3 text-[0.95rem] uppercase leading-7 tracking-[0.22em]"><p>{event.label}</p><p>Kinshasa, Congo</p></div>
          </div>
        </div>
      ),
    },
    {
      key: "guest",
      tone: "light",
      render: (t) => (
        <>
          <Title className="normal-case" style={{ color: t.accent }}>Cher(e) {guest.firstName.trim()},</Title>
          <p className="mx-auto mt-4 max-w-sm font-slab font-light text-[1.15rem] leading-8">{settings.invitationText}</p>
          <p className="mx-auto mt-3 max-w-sm font-slab font-light text-[1.15rem] leading-8">
            Nous serons heureux de vous accueillir {details.venue && details.venue !== "Lieu à confirmer" ? <>{/^h[ôo]tel/i.test(details.venue) ? "à l'" : "au "}<strong className="font-semibold">{details.venue}</strong>, </> : null}{details.address}.
          </p>
        </>
      ),
    },
    {
      key: "calendar",
      tone: "light",
      render: (t) => (
        <>
          <div className="mb-8 grid grid-cols-3 gap-2" aria-hidden>
            {[gallery1, gallery2, gallery4].map((src) => (
              <img key={src} src={src} alt="" width={360} height={540} loading={PDF_MODE ? "eager" : "lazy"} decoding="async" className="aspect-[4/5] w-full object-cover grayscale" />
            ))}
          </div>
          <Caps style={{ color: t.accent }}>Ce jour-là</Caps>
          <DayStrip date={date} accent={t.accent} ink={t.ink} paperInk={theme.paper} />
          <div className="mx-auto mt-6 flex items-center justify-center gap-3 font-slab uppercase" style={{ color: t.accent }}>
            <span className="text-[1rem] font-normal">{fmt(date, { weekday: "long" })}</span>
            <span aria-hidden className="h-10 w-px" style={{ background: t.accent }} />
            <span className="text-[2.6rem] font-semibold leading-none">{fmt(date, { day: "numeric" })}</span>
            <span className="text-left text-[0.85rem] font-semibold leading-tight">{monthName}<br />{fmt(date, { year: "numeric" })}</span>
            <span aria-hidden className="h-10 w-px" style={{ background: t.accent }} />
            <span className="text-[1rem] font-normal">à {event.time.split(" ")[0]}</span>
          </div>
          <Countdown target={date} color={t.accent} />
        </>
      ),
    },
    {
      key: "program",
      tone: "strong",
      render: (t) => (
        <>
          <div className="relative">
          <Title style={{ color: t.accent }}>Programme</Title>
          {(details.venue || event.venue) && (
            <p className="mt-2 font-slab font-light text-[1.1rem] leading-6">
              {/* « Hôtel – Salle » : l'hôtel puis la salle, chacun sur sa ligne */}
              {(details.venue || event.venue).split(" – ").map((part) => (
                <span key={part} className="block">{part}</span>
              ))}
              <span className="mt-1 block text-[0.95rem] opacity-85">{details.address || event.address}</span>
            </p>
          )}
          <ol className="relative mx-auto mt-8 max-w-[300px] text-left">
            <span aria-hidden className="absolute bottom-2 left-[7px] top-2 w-px" style={{ background: `${t.ink}55` }} />
            {programItems.map((item, index) => (
              <li key={`${item.time}-${index}`} className="relative pb-6 pl-8 last:pb-0">
                <span aria-hidden className="absolute left-0 top-[0.45rem] h-[15px] w-[15px] rounded-full border" style={{ borderColor: t.accent, background: theme.band }} />
                <p className="font-slab text-[1.4rem] font-semibold leading-none" style={{ color: t.accent }}>{item.time}</p>
                <Caps className="mt-1.5">{item.title}</Caps>
                {item.text && <p className="mt-1 font-slab font-light text-base leading-6 opacity-90">{item.text}</p>}
              </li>
            ))}
          </ol>
          </div>
        </>
      ),
    },
    {
      key: "dress",
      tone: "strong",
      render: (t) => (
        <>
          <Title style={{ color: t.accent }}>Dress code</Title>
          {eventKey === "customary" ? (
            <>
              <p className="mt-3 font-slab font-light text-xl">Tenue en pagne</p>
              {/* Les pagnes des deux familles : mauve (Kalemba) et bleu (Kasenga) */}
              <div className="mx-auto mt-6 grid max-w-sm grid-cols-2 gap-4">
                {[
                  { src: pagneKalemba, label: "Famille de Jessica", family: "Kalemba", color: "mauve" },
                  { src: pagneKasenga, label: "Famille de Geldy", family: "Kasenga", color: "bleu" },
                ].map((item) => (
                  <figure key={item.family} className="m-0 flex flex-col items-center gap-3">
                    <img
                      src={item.src}
                      alt={`Pagne ${item.color} de la famille ${item.family}`}
                      width={400}
                      height={400}
                      loading={PDF_MODE ? "eager" : "lazy"}
                      decoding="async"
                      className="aspect-square w-full rounded-md object-cover"
                    />
                    <figcaption>
                      <span className="block font-slab font-light text-base">{item.label}</span>
                      <Caps className="opacity-85">{item.family}</Caps>
                    </figcaption>
                  </figure>
                ))}
              </div>
            </>
          ) : event.palette.length > 0 ? (
            <>
              <p className="mx-auto mt-3 max-w-xs font-slab font-light text-[1.15rem] leading-7">{event.themeNote}</p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                {event.palette.map((color, index) => (
                  <div key={color} className="flex w-14 flex-col items-center gap-2">
                    <span className="h-10 w-10 rounded-full ring-1 ring-black/10" style={{ background: color }} />
                    <span className="font-slab text-[10px] uppercase leading-3 tracking-[0.1em] opacity-85">{event.colorNames[index]}</span>
                  </div>
                ))}
              </div>
              {eventKey !== "civil" && (details.note || event.themeNote) && (
                <p className="mx-auto mt-6 max-w-xs font-slab font-light text-base leading-7 opacity-90">{event.themeNote}</p>
              )}
            </>
          ) : (
            // Pas de couleur imposée (soirée) : une seule phrase, puis les interdits
            <p className="mx-auto mt-3 max-w-xs font-slab font-light text-[1.15rem] leading-7">{event.theme}. {event.themeNote}</p>
          )}
          <DressRestrictions eventKey={eventKey} className="mt-7" />
        </>
      ),
    },
    ...(settings.contribution.enabled && eventKey !== "civil"
      ? [{
          key: "gifts",
          tone: "strong" as const,
          render: (t: Tone) => (
            <>
              <Title style={{ color: t.accent }}>Cadeaux</Title>
              <p className="mx-auto mt-3 max-w-xs font-slab font-light text-[1.15rem] leading-7">{JessicaGeldi.cagnotte.message}</p>
            </>
          ),
        }]
      : []),
    {
      key: "confirm",
      tone: "light",
      render: (t) =>
        PDF_MODE ? (
          <div>
            <Title style={{ color: t.accent }}>Confirmer ma présence</Title>
            <p className="mx-auto mt-2 max-w-xs font-slab font-light text-lg leading-7">Merci de nous répondre sur votre invitation en ligne.</p>
            <a
              ref={confirmLinkRef}
              href={invitationUrl}
              className="mx-auto mt-6 flex min-h-12 max-w-xs items-center justify-center px-6 font-slab text-[11px] uppercase tracking-[0.18em]"
              style={{ background: t.accent, color: t.onAccent }}
            >
              Confirmer ou modifier
            </a>
          </div>
        ) : (
          <PresenceConfirm guest={guest} token={token} accent={t.accent} ink={t.ink} onAccent={t.onAccent} />
        ),
    },
    {
      key: "closing",
      tone: "light",
      render: () => (
        <div className="rounded-[22px] px-6 py-10" style={{ background: theme.band, color: theme.bandInk }}>
          <p className="font-signature text-[2rem] leading-snug">Avec impatience de vous retrouver</p>
          <p className="signature mt-5 text-[2.8rem] leading-none" style={{ color: theme.bandAccent }}>Geldy &amp; Jessica</p>
          <Caps className="mt-3 opacity-85">{dd} / {mm} / 20{yy}, Kinshasa</Caps>
        </div>
      ),
    },
  ];

  useEffect(() => {
    if (!PDF_MODE) return;
    const id = window.setTimeout(() => void exportPdf(), 600);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main style={{ "--page-bg": pageThemes[eventKey].bandDeep } as CSSProperties} className={`min-h-dvh overflow-x-hidden bg-[var(--page-bg)] sm:px-5 sm:py-10 print:min-h-0 print:bg-transparent print:p-0 ${PDF_MODE ? "invitation-print" : ""}`}>
      <div className="mx-auto w-full max-w-[480px]">
        {PDF_MODE && (
          <div className="sticky top-0 z-20 mx-auto mb-4 flex items-center justify-between gap-3 bg-[var(--page-bg)] px-5 py-3 font-slab text-[12px] text-white/85 print:hidden sm:px-0">
            <span aria-live="polite">
              {pdfState === "working" ? "Préparation du PDF…" : pdfState === "error" ? "Le PDF n'a pas pu être préparé." : "Choisissez « Enregistrer au format PDF » dans la fenêtre d'impression."}
            </span>
            <button type="button" disabled={pdfState === "working"} onClick={() => void exportPdf()} className="h-9 rounded-full bg-white px-4 text-[12px] font-medium text-black disabled:opacity-50">
              Enregistrer en PDF
            </button>
          </div>
        )}

        {showBack && !PDF_MODE && (
          <Link href={`/invitation/${token}`} className="mx-5 mb-4 mt-4 inline-flex min-h-11 items-center gap-2 font-slab text-[10px] uppercase tracking-[0.24em] text-white/75 sm:mx-0 sm:mt-0">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Toutes mes invitations
          </Link>
        )}

        <article ref={cardRef} className={`shadow-[0_40px_90px_-40px_rgba(0,0,0,0.7)] print:shadow-none ${PDF_MODE ? "w-[480px] max-w-none" : ""}`} style={{ color: theme.ink }}>

          {sections.map((section, index) => {
            const tone = section.tone === "strong" ? strong : light;
            // Coutumier : motif Kuba en filigrane, par-dessus le fond de la section
            const sectionStyle: CSSProperties =
              eventKey === "customary" && section.key === "opening"
                ? { ...tone.style, background: `${kubaPattern(section.tone === "strong" ? theme.bandInk : theme.accent, section.tone === "strong" ? 0.1 : 0.09)}, ${tone.style.background}` }
                : tone.style;
            const previous = sections[index - 1];
            // Dans une même zone claire, les sections s'enchaînent sans rupture, juste un peu d'air.
            const continues = previous && previous.tone === section.tone;
            const spacing = index === 0 ? "!p-0" : continues ? "pt-2" : "pt-12";
            const closing = section.key === "closing" ? "!px-5 !pb-5 !pt-4" : "";
            const cover = "";
            return (
              <Fragment key={section.key}>
              <Panel id={section.key === "confirm" ? "confirmer" : undefined} style={sectionStyle} className={`${spacing} ${closing} ${cover}`} background={section.background}>
                {section.render(tone)}
              </Panel>
              {index === 0 && (
                // Premier séparateur : le sceau de cire GJ, à cheval entre la page de garde et la suite
                <div
                  aria-hidden
                  className="relative z-20 flex h-0 justify-center"
                  style={{ "--seal-light": seal[0], "--seal-mid": seal[1], "--seal-dark": seal[2] } as CSSProperties}
                >
                  <WaxSeal className="h-16 w-16 -translate-y-1/2" />
                </div>
              )}
              </Fragment>
            );
          })}
        </article>
      </div>
    </main>
  );
}

export default function Invitation() {
  const [, dateParams] = useRoute("/invitation/:token/:date");
  const [, baseParams] = useRoute("/invitation/:token");
  const token = dateParams?.token ?? baseParams?.token;
  const dateParam = dateParams?.date as WeddingEventKey | undefined;

  const { data: guest, isLoading, error } = useQuery<InvitationGuest>({
    queryKey: [`/api/invitation/${token}`],
    enabled: !!token,
  });
  const { data: settings, isLoading: settingsLoading } = useQuery<SiteSettings>({ queryKey: ["/api/site-settings"] });

  if (isLoading || settingsLoading) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-[#2b2522] p-6">
        <Skeleton className="h-10 w-64 rounded-none" />
        <Skeleton className="h-[540px] w-full max-w-md rounded-none" />
      </div>
    );
  }

  if (error || !guest || !token || !settings) {
    return (
      <div className="cream-band flex min-h-dvh flex-col items-center justify-center gap-6 p-6 text-center">
        <p className="signature text-6xl">{JessicaGeldi.brand}</p>
        <h1 className="font-slab font-light text-2xl">Invitation introuvable</h1>
        <p className="max-w-sm text-base leading-7 opacity-70">Ce lien semble invalide ou a expiré. Veuillez contacter les mariés directement.</p>
      </div>
    );
  }

  const dates = getEventKeys(guest.invitedCeremonyChoice || guest.ceremonyChoice);
  const requested = dateParam && eventKeys.includes(dateParam) ? dateParam : null;

  if (!requested || !dates.includes(requested)) {
    if (dates.length === 1) return <InvitationPage guest={guest} token={token} eventKey={dates[0]} settings={settings} />;
    return <TransitPage guest={guest} token={token} dates={dates} />;
  }

  return <InvitationPage guest={guest} token={token} eventKey={requested} settings={settings} showBack={dates.length > 1} />;
}
