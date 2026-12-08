import type { CSSProperties } from "react";
import type { WeddingEventKey } from "@shared/JessicaGeldi";

/*
 * Couleurs des pages d'événement. Chaque valeur est un triplet RVB pour que Tailwind
 * puisse appliquer l'opacité (`text-tink/70`) : voir les couleurs `t*` de tailwind.config.ts
 * et les valeurs par défaut (bordeaux & crème) dans index.css.
 */
type PageTheme = {
  band: string;
  bandDeep: string;
  bandInk: string;
  lace: string;
  paper: string;
  ink: string;
  accent: string;
  seal: [string, string, string];
};

const hex = (value: string) => {
  const n = Number.parseInt(value.slice(1), 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
};

export const pageThemes: Record<WeddingEventKey, PageTheme> = {
  // Couleurs reprises des faire-part imprimés : le site et les cartes vont ensemble
  // Coutumier : marine et crème
  customary: {
    band: "#18204c",
    bandDeep: "#11153A",
    bandInk: "#ffedcf",
    lace: "#E8CFA0",
    paper: "#ffedcf",
    ink: "#18204c",
    accent: "#18204c",
    seal: ["#4A5290", "#1B2152", "#0C0F2B"],
  },
  // Civil et bénédiction : vert sauge et jaune pâle
  civil: {
    band: "#58715b",
    bandDeep: "#3E5444",
    bandInk: "#fbe8bd",
    lace: "#EDC48A",
    paper: "#fbe8bd",
    ink: "#58715b",
    accent: "#58715b",
    seal: ["#86A08C", "#58725E", "#2F4234"],
  },
  // Soirée dansante : bordeaux et pêche
  evening: {
    band: "#630213",
    bandDeep: "#45050F",
    bandInk: "#fee5c7",
    lace: "#E9C9A2",
    paper: "#fee5c7",
    ink: "#630213",
    accent: "#630213",
    seal: ["#B0404F", "#710B20", "#3E0510"],
  },
};

export function themeVars(key: WeddingEventKey): CSSProperties {
  const t = pageThemes[key];
  return {
    "--band": hex(t.band),
    "--band-deep": hex(t.bandDeep),
    "--band-ink": hex(t.bandInk),
    "--lace": hex(t.lace),
    "--paper": hex(t.paper),
    "--ink": hex(t.ink),
    "--accent": hex(t.accent),
    "--seal-light": t.seal[0],
    "--seal-mid": t.seal[1],
    "--seal-dark": t.seal[2],
  } as CSSProperties;
}
