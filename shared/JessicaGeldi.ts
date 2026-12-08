// Boissons proposées par catégorie (et non plus par marque).
export const beverageCategories = ["Soft", "Bière", "Vin", "Champagne", "Whisky"] as const;

export const eventChoices = ["customary", "civil", "evening"] as const;
export type EventChoice = (typeof eventChoices)[number];
export type WeddingEventKey = EventChoice;

// Plan de table : 10 personnes par table
export const SEATS_PER_TABLE = 10;

export const weddingEvents: Record<WeddingEventKey, {
  key: WeddingEventKey;
  slug: string;
  label: string;
  shortLabel: string;
  date: string;
  iso: string;
  time: string;
  /** Hôtel et salle */
  venue: string;
  /** Adresse postale */
  address: string;
  theme: string;
  themeNote: string;
  capacity: number;
  palette: string[];
  colorNames: string[];
  /** Couleurs à ne pas porter (affichées barrées dans le dress code) */
  forbiddenColors?: { name: string; hex: string }[];
  /** Consignes vestimentaires supplémentaires */
  dressRules?: string[];
  accent: string;
  background: string;
  ink: string;
}> = {
  customary: {
    key: "customary",
    slug: "coutumier",
    label: "Mariage coutumier",
    shortLabel: "Coutumier",
    date: "Mercredi 10 février 2027",
    iso: "2027-02-10T18:00:00+01:00",
    time: "18H",
    venue: "Pullman Kinshasa Grand Hotel – Salon Congo",
    address: "4, avenue Batetela, Gombe, Kinshasa",
    theme: "Tenue en pagne",
    themeNote: "Mauve : famille Kalemba. Bleu : famille Kasenga.",
    capacity: 300,
    palette: ["#76268C", "#1639AD"],
    colorNames: ["Mauve (famille Kalemba)", "Bleu (famille Kasenga)"],
    accent: "#18204c",
    background: "#FBEDD0",
    ink: "#171D43",
  },
  civil: {
    key: "civil",
    slug: "civil",
    label: "Mariage civil & bénédiction",
    shortLabel: "Civil & bénédiction",
    date: "Vendredi 12 février 2027",
    iso: "2027-02-12T13:00:00+01:00",
    time: "13H (civil) et 15H (bénédiction)",
    venue: "Hôtel Hilton – Salle La Majesté",
    address: "10, avenue Wagenia, Gombe, Kinshasa",
    theme: "Pastel",
    themeNote: "Tenue dans des tons pastel ou clairs. Le blanc est réservé aux mariés.",
    capacity: 150,
    palette: ["#F8D7DA", "#CDE7F0", "#DCC6E8", "#FFF4C7"],
    colorNames: ["Rose", "Bleu ciel", "Lilas", "Crème"],
    accent: "#58715b",
    background: "#FBE8BF",
    ink: "#456352",
  },
  evening: {
    key: "evening",
    slug: "soiree",
    label: "Soirée dansante",
    shortLabel: "Soirée",
    date: "Samedi 13 février 2027",
    iso: "2027-02-13T19:00:00+01:00",
    time: "19H",
    venue: "Fleuve Congo Hotel – Salle ICC",
    address: "119, boulevard Colonel Tshatshi, Gombe, Kinshasa",
    theme: "Tenue de gala",
    themeNote: "Toutes les couleurs sont les bienvenues, à l’exception du blanc, réservé aux mariés.",
    capacity: 500,
    palette: [],
    colorNames: [],
    accent: "#630213",
    background: "#FDE5CA",
    ink: "#710B20",
  },
};

export function getEventKeys(choice?: string | null): WeddingEventKey[] {
  if (choice == null || choice === "all" || choice === "both") {
    return ["customary", "civil", "evening"];
  }
  if (!choice.trim()) return [];
  const keys = choice
    .split(",")
    .map((key) => key.trim())
    .filter((key): key is WeddingEventKey =>
      key === "customary" || key === "civil" || key === "evening",
    );
  return Array.from(new Set(keys));
}

/** L'événement auquel appartient une invitation (une invitation = un seul événement), ou null si elle est à répartir. */
export function getGuestEvent(guest: { invitedCeremonyChoice?: string | null; ceremonyChoice?: string | null }): WeddingEventKey | null {
  const keys = getEventKeys(guest.invitedCeremonyChoice || guest.ceremonyChoice);
  return keys.length === 1 ? keys[0] : null;
}

export function isWeddingEventKey(value: unknown): value is WeddingEventKey {
  return value === "customary" || value === "civil" || value === "evening";
}

export function joinEventKeys(keys: WeddingEventKey[]) {
  return Array.from(new Set(keys)).join(",");
}

export const JessicaGeldi = {
  brand: "Geldy & Jessica",
  title: "Geldy & Jessica",
  tagline: "Trois rendez-vous, trois ambiances, une même promesse d'amour.",
  weddingDate: new Date(weddingEvents.customary.iso),
  date: {
    display: weddingEvents.customary.date,
    iso: "2027-02-10",
    time: "Coutumier à 18H",
  },
  secondDate: {
    display: weddingEvents.civil.date,
    iso: "2027-02-12",
    time: "Civil à 13H, bénédiction à 15H",
  },
  ceremony: weddingEvents,
  location: "Kinshasa",
  couple: {
    bride: "Jessica",
    groom: "Geldy",
    statement:
      "Nous serons heureux de vous compter parmi nous pour célébrer notre union, entourés de nos familles et de ceux que nous aimons.",
    narrative:
      "Notre mariage se vivra en trois temps : la chaleur du coutumier, la douceur du civil et de la bénédiction, puis la fête d'une soirée dansante.",
  },
  hero: {
    eyebrow: "Invitation officielle",
    image: "",
    youtubeId: "",
  },
  story: [
    {
      period: "10 février · Pullman Hotel",
      title: "Mariage coutumier",
      body: "Une célébration familiale et chaleureuse pour honorer nos traditions.",
      image: null as null | string,
    },
    {
      period: "12 février · Hilton Hotel",
      title: "Mariage civil & bénédiction",
      body: "Une célébration pastel, douce et lumineuse pour officialiser et bénir notre union.",
      image: null as null | string,
    },
    {
      period: "13 février · Fleuve Congo Hotel",
      title: "Soirée dansante",
      body: "Une soirée chic et élégante pour danser et célébrer ensemble jusqu'au bout de la nuit.",
      image: null as null | string,
    },
  ],
  programme: Object.values(weddingEvents).map((event) => ({
    time: `${event.date} · ${event.time}`,
    title: event.label,
    body: `${event.theme} · ${event.venue}, Kinshasa.`,
    theme: event.key,
  })),
  dresscode: weddingEvents,
  venues: Object.values(weddingEvents).map((event) => ({
    label: event.label,
    name: event.venue,
    address: "Kinshasa",
    city: "Kinshasa",
    time: `${event.date} · ${event.time}`,
    note: event.themeNote,
    theme: event.key,
    mapsUrl: "https://maps.google.com/?q=Kinshasa",
  })),
  cagnotte: {
    title: "Cadeaux",
    message:
      "Si vous souhaitez nous faire un cadeau, une enveloppe nous aidera à aménager notre nouveau foyer.",
    iban: "",
    ibanName: "",
    note: "",
  },
  faq: [
    {
      q: "À quelles célébrations suis-je invité(e) ?",
      a: "Votre lien personnalisé affiche uniquement les invitations prévues pour vous. Certains invités peuvent être conviés à une seule célébration, d'autres à plusieurs.",
    },
    {
      q: "Quels sont les thèmes ?",
      a: "Tenue en pagne pour le coutumier, tons pastel ou clairs pour le civil et la bénédiction, tenue de gala pour la soirée. Le blanc est réservé aux mariés pour les deux dernières célébrations.",
    },
    {
      q: "Quels sont les horaires ?",
      a: "Le coutumier aura lieu le mercredi 10 février 2027 au Pullman Hotel, le civil et la bénédiction le vendredi 12 février 2027 au Hilton Hotel, et la soirée dansante le samedi 13 février 2027 au Fleuve Congo Hotel.",
    },
    {
      q: "Puis-je venir accompagné(e) ?",
      a: "Votre invitation précise le nombre de places prévues. Merci de confirmer votre présence via le RSVP afin que l'organisation soit exacte.",
    },
  ],
};
