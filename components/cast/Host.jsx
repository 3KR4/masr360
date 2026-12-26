"use client";
import Character from "@/components/cast/Character";
import useTranslate from "@/Contexts/useTranslation";

/**
 * Who stands where, and how they behave there. What they say is in lang/*.js,
 * under `cast.spots`, with the same keys.
 */
const SPOTS = {
  // hudhud: messages, support, news
  footer: { id: "hudhud", face: "happy", enter: "wave", looks: "start" },
  support: { id: "hudhud", face: "proud", enter: "wave", looks: "start" },
  supportSent: { id: "hudhud", face: "proud", enter: "announce" },
  noTickets: { id: "hudhud", face: "sleepy" },
  loadFailed: { id: "hudhud", face: "sad", enter: "startle" },

  // bissa: places, governorates, nights, photos
  places: { id: "bissa", face: "smug", enter: "wave" },
  governorates: { id: "bissa", face: "happy", enter: "wave" },
  nights: { id: "bissa", face: "neutral", enter: "wave" },
  events: { id: "bissa", face: "focus", enter: "wave" },
  exploring: { id: "bissa", face: "focus", enter: "snap" },
  notFound: { id: "bissa", face: "smug", enter: "wave" },
  noResults: { id: "bissa", face: "sad" },
  noBookings: { id: "bissa", face: "sleepy" },
  noFavorites: { id: "bissa", face: "happy", enter: "trust" },
  about: { id: "bissa", face: "happy", enter: "snap" },
  photo: { id: "bissa", face: "focus", enter: "snap" },

  // qolla: credits, the marketplace, paying
  marketplace: { id: "qolla", face: "happy", enter: "wave" },
  noProducts: { id: "qolla", face: "shy" },
  emptyCart: { id: "qolla", face: "shy", enter: "wave" },
  noOrders: { id: "qolla", face: "neutral", enter: "wave" },
  paidWithCredits: { id: "qolla", face: "happy", enter: "pour" },
  orderPlaced: { id: "qolla", face: "love", enter: "cheer" },
  wallet: { id: "qolla", face: "proud", enter: "pour" },
  emptyWallet: { id: "qolla", face: "neutral", enter: "wave" },

  // the guardian: the games, and the door (sign in)
  quests: { id: "guardian", face: "happy", enter: "wave" },
  badges: { id: "guardian", face: "happy", enter: "cheer" },
  play: { id: "guardian", face: "neutral", enter: "wave" },
  victory: { id: "guardian", face: "happy", enter: "cheer" },
  defeat: { id: "guardian", face: "sad" },
  noCredits: { id: "guardian", face: "innocent", enter: "wave" },
  door: { id: "guardian", face: "happy", enter: "wave" },
};

/** A character at its place on the site. Anything passed goes over the spot's own. */
export default function Host({ spot, ...props }) {
  const t = useTranslate();
  const { hello, lines, options } = t.cast.spots[spot] || {};
  // tapped again and again: first what goes with the place, then the usual jokes
  const crew = t.cast.crew[SPOTS[spot].id];
  const known = new Set([hello, ...(lines || []).map((line) => line.text ?? line)]);
  const more = lines && spot !== "emptyWallet" ? crew.lines.filter((line) => !known.has(line.text ?? line)) : [];
  return (
    <Character
      {...SPOTS[spot]}
      hello={hello}
      lines={lines && [...lines, ...more]}
      options={{ banner: crew.banner, ...options }}
      {...props}
    />
  );
}
