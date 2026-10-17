import { useState } from "react";

export function RatingStars({ rating, size = 15 }) {
  const value = rating ? Math.round(parseFloat(rating)) : 0;
  return (
    <span
      className="inline-flex items-center gap-0.5"
      aria-label={rating ? `Rated ${rating} out of 5` : "No ratings yet"}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <i
          key={n}
          className={`bi ${n <= value ? "bi-star-fill text-amber-400" : "bi-star text-[var(--color-border-strong)]"}`}
          style={{ fontSize: size }}
          aria-hidden="true"
        ></i>
      ))}
    </span>
  );
}

export function RatingStarsInput({ value = 0, onChange, size = 28, disabled = false }) {
  const [hover, setHover] = useState(0);
  const active = hover || value;

  return (
    <span className="inline-flex items-center gap-1" role="radiogroup" aria-label="Select a rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n !== 1 ? "s" : ""}`}
          disabled={disabled}
          onMouseEnter={() => setHover(n)}
          onMouseLeave={() => setHover(0)}
          onClick={() => onChange?.(n)}
          className="leading-none transition-transform hover:scale-110 disabled:cursor-not-allowed disabled:hover:scale-100"
        >
          <i
            className={`bi ${n <= active ? "bi-star-fill text-amber-400" : "bi-star text-[var(--color-border-strong)]"}`}
            style={{ fontSize: size }}
            aria-hidden="true"
          ></i>
        </button>
      ))}
    </span>
  );
}
