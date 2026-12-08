import {
  Archivo_Black,
  Bebas_Neue,
  Caveat,
  DM_Serif_Display,
  Fraunces,
  Geist,
  Josefin_Sans,
  Playfair_Display,
  Poppins,
  Space_Grotesk,
} from "next/font/google";
import type { FontId } from "@/core/brand/kit";

// Self-hosted by Next at build time, so designs look the same everywhere.
const geist = Geist({ subsets: ["latin"] });
const fraunces = Fraunces({ subsets: ["latin"] });
const playfair = Playfair_Display({ subsets: ["latin"] });
const dmSerif = DM_Serif_Display({ subsets: ["latin"], weight: "400" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"] });
const poppins = Poppins({ subsets: ["latin"], weight: ["400", "600", "700"] });
const josefin = Josefin_Sans({ subsets: ["latin"] });
const bebas = Bebas_Neue({ subsets: ["latin"], weight: "400" });
const archivoBlack = Archivo_Black({ subsets: ["latin"], weight: "400" });
const caveat = Caveat({ subsets: ["latin"] });

/** CSS font-family for each studio font. */
export const FONT_FAMILY: Record<FontId, string> = {
  geist: geist.style.fontFamily,
  fraunces: fraunces.style.fontFamily,
  playfair: playfair.style.fontFamily,
  dmSerif: dmSerif.style.fontFamily,
  spaceGrotesk: spaceGrotesk.style.fontFamily,
  poppins: poppins.style.fontFamily,
  josefin: josefin.style.fontFamily,
  bebas: bebas.style.fontFamily,
  archivoBlack: archivoBlack.style.fontFamily,
  caveat: caveat.style.fontFamily,
};

/** Bold weight that exists for each font. */
export const FONT_BOLD: Record<FontId, number> = {
  geist: 700,
  fraunces: 700,
  playfair: 700,
  dmSerif: 400,
  spaceGrotesk: 700,
  poppins: 700,
  josefin: 700,
  bebas: 400,
  archivoBlack: 400,
  caveat: 700,
};
