import localFont from "next/font/local";
import { Poppins, Alexandria } from "next/font/google";

// Brand primary / display face (MASR 360 Brand Guidelines → Gotham Black)
export const gotham = localFont({
  src: "./fonts/Gotham-Black.otf",
  weight: "900",
  style: "normal",
  display: "swap",
  variable: "--font-gotham",
  fallback: ["Poppins", "Arial Black", "sans-serif"],
});

// Brand "type in use" (Light, Regular, Medium, SemiBold, Bold)
export const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  display: "swap",
  variable: "--font-poppins",
});

// Arabic companion: geometric, heavy-capable, named after an Egyptian city.
// Loaded as the variable font (all weights 100–900 in one file per subset).
// Don't list static weights here: Google then serves "/l/font?kit=…" URLs that
// Turbopack can't resolve ("next/font/google queries have exactly one entry").
export const alexandria = Alexandria({
  subsets: ["arabic", "latin"],
  weight: "variable",
  display: "swap",
  variable: "--font-alexandria",
});

export const fontVariables = `${gotham.variable} ${poppins.variable} ${alexandria.variable}`;
