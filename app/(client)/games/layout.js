import { Noto_Sans_Egyptian_Hieroglyphs } from "next/font/google";
import GameComingSoon from "@/components/games/GameComingSoon";

// Hieroglyphs for the tomb walls (coming-soon page, and the open tomb on the hub)
const glyphFont = Noto_Sans_Egyptian_Hieroglyphs({
  subsets: ["egyptian-hieroglyphs"],
  weight: "400",
  display: "swap",
  variable: "--font-glyph",
});

// Flip NEXT_PUBLIC_GAME_LAUNCHED=true in the env when the game is ready.
// Until then every /games route shows the coming-soon page.
const GAME_LAUNCHED = process.env.NEXT_PUBLIC_GAME_LAUNCHED === "true";

export default function GamesLayout({ children }) {
  // after launch the hub still opens with the (now open) tomb, which needs the glyph font
  if (GAME_LAUNCHED)
    return (
      <div className={glyphFont.variable} style={{ display: "contents" }}>
        {children}
      </div>
    );

  return (
    <div className={glyphFont.variable} style={{ flex: 1, display: "flex", flexDirection: "column" }}>
      <GameComingSoon />
    </div>
  );
}
