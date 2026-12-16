import "@/styles/components/star-rating.css";

// Same paths as MUI's Star / StarBorder icons, so it looks identical
const STAR =
  "M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z";
const STAR_BORDER =
  "M22 9.24l-7.19-.62L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21 12 17.27 18.18 21l-1.63-7.03L22 9.24zM12 15.4l-3.76 2.27 1-4.28-3.32-2.88 4.38-.38L12 6.1l1.71 4.04 4.38.38-3.32 2.88 1 4.28L12 15.4z";

const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
    <path d={d} />
  </svg>
);

/**
 * Read-only star rating (replaces MUI's read-only <Rating>). Plain markup and
 * CSS: renders on the server with its styles, and adds no JS to the page.
 *
 * size  font-size of one star (px number or CSS length)
 */
export default function StarRating({
  value = 0,
  max = 5,
  size = 18,
  color = "var(--main-color)",
  className = "",
}) {
  const rate = Math.max(0, Math.min(max, Math.round((Number(value) || 0) * 10) / 10));
  return (
    <span
      className={`star-rating ${className}`}
      role="img"
      aria-label={`${rate} Star${rate === 1 ? "" : "s"}`}
      style={{
        fontSize: typeof size === "number" ? `${size}px` : size,
        "--star-color": color,
      }}
    >
      {Array.from({ length: max }, (_, i) => {
        const fill = Math.max(0, Math.min(1, rate - i));
        return (
          <span key={i} className="star-rating__star">
            <span className="star-rating__empty">
              <Icon d={STAR_BORDER} />
            </span>
            {fill > 0 && (
              <span className="star-rating__fill" style={{ width: `${fill * 100}%` }}>
                <Icon d={STAR} />
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}
