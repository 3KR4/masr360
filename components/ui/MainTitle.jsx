import "@/styles/components/main-title.css";

/*
 * Section / page title.
 *
 * New look (2026-12 trial): an optional eyebrow pill, then the title split in
 * two lines: the first half in the title colour, the rest in the brand
 * gradient (like the "What is M360?" block on the home page).
 *
 * LEGACY = true brings back the old look (the title flanked by "sun-ray"
 * dashes) everywhere at once; the eyebrow is then dropped.
 */
const LEGACY = false;

/** [first half, rest] of a title, by words (also used by the hero slides) */
export const splitTitle = (text) => {
  // a lone "." / "&" / "-" sticks to the word before it, so a line never
  // starts with punctuation ("PLAY . EXPLORE . WIN" -> "PLAY . EXPLORE ." / "WIN")
  const words = text
    .trim()
    .split(/\s+/)
    .reduce((acc, w) => {
      if (acc.length && /^[^\p{L}\p{N}]+$/u.test(w)) acc[acc.length - 1] += ` ${w}`;
      else acc.push(w);
      return acc;
    }, []);
  if (words.length < 2) return [null, words[0] || ""];
  const cut = Math.ceil(words.length / 2);
  return [words.slice(0, cut).join(" "), words.slice(cut).join(" ")];
};

export default function MainTitle({
  as: Tag = "h2",
  eyebrow,
  id,
  className = "",
  children,
}) {
  if (LEGACY) {
    return (
      <Tag id={id} className={`main-title ${className}`.trim()}>
        <hr />
        {children}
        <hr />
      </Tag>
    );
  }

  const text =
    typeof children === "string" || typeof children === "number"
      ? String(children)
      : null;
  const [head, tail] = text ? splitTitle(text) : [null, null];

  return (
    <>
      {eyebrow && <span className="mt-eyebrow">{eyebrow}</span>}
      <Tag id={id} className={`main-title mt ${className}`.trim()}>
        {text ? (
          <>
            {head && <span className="mt-a">{head}</span>}
            {head && " "}
            <span className="mt-b">{tail}</span>
          </>
        ) : (
          <span className="mt-b">{children}</span>
        )}
      </Tag>
    </>
  );
}
