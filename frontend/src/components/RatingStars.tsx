import { Star } from "./icons";

export type RatingControl = {
  value: number;
  pending: boolean;
  onChange: (rating: number) => void;
};

export function RatingStars({
  value,
  pending,
  onChange,
  label,
}: RatingControl & { label: string }) {
  return (
    <span
      className={"native-library-rating" + (value > 0 ? " is-rated" : "")}
      role="group"
      aria-label={`Rating for ${label}`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          className={"native-library-rating__star" + (value >= star ? " is-active" : "")}
          aria-label={`${star} star${star === 1 ? "" : "s"} for ${label}`}
          aria-pressed={value === star}
          disabled={pending}
          onClick={() => onChange(value === star ? 0 : star)}
        >
          <Star aria-hidden="true" fill={value >= star ? "currentColor" : "none"} />
        </button>
      ))}
    </span>
  );
}
