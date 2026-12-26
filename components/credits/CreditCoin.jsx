import "@/styles/components/credits.css";

/** The M360 coin at a fixed size, in px. Inside a line of text, use CoinIcon. */
export default function CreditCoin({ size = 56, className = "" }) {
  return (
    <span
      className={`ccoin ${size > 64 ? "is-big" : ""} ${className}`.trim()}
      style={{ "--coin": `${size}px` }}
      aria-hidden="true"
    />
  );
}
