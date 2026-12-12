import { Kiosk } from "@/components/kiosk/kiosk";

/**
 * The home page is a retro arcade at night: each cabinet is a project, the jukebox is
 * About, the high-score board is the Tiptap work and the prize counter is Contact. Every
 * station is also in the top bar, and the same content in plain reading order lives at
 * /classic ("Résumé view").
 */
export default function Home() {
  return (
    <main id="main">
      <Kiosk />
    </main>
  );
}
