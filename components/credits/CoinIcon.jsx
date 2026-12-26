/**
 * The M360 coin as an inline icon, a drop-in for a react-icons one: it follows
 * the font size, a touch bigger so the M stays readable. It keeps its own gold.
 * For a coin of a fixed size, use CreditCoin.
 */
export default function CoinIcon({ className = "", ...props }) {
  return (
    <svg
      viewBox="0 0 128 128"
      width="1.3em"
      height="1.3em"
      className={`coin-icon ${className}`.trim()}
      style={{ verticalAlign: "-0.3em" }}
      aria-hidden="true"
      {...props}
    >
      <image href="/brand/coins/coin-128.webp" width="128" height="128" />
    </svg>
  );
}
