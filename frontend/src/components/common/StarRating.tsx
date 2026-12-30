import { ratingsLabel } from "../../utils/plural";

interface StarsProps {
  value: number;
  className?: string;
}

// П'ять зірок, зафарбованих на value із 5 (підтримує дробові значення, наприклад 4.5)
export function Stars({ value, className = "text-base" }: StarsProps) {
  const rounded = Math.round(Number(value) * 10) / 10;
  const percent = (Math.min(Math.max(rounded, 0), 5) / 5) * 100;

  return (
    <span
      className={`relative inline-block leading-none ${className}`}
      aria-label={`Рейтинг ${rounded} з 5`}
    >
      <span className="text-navy/20">★★★★★</span>
      <span
        className="absolute left-0 top-0 overflow-hidden whitespace-nowrap text-navy"
        style={{ width: `${percent}%` }}
      >
        ★★★★★
      </span>
    </span>
  );
}

interface StarRatingProps {
  value: number;
  count?: number;
}

export default function StarRating({ value, count }: StarRatingProps) {
  const rounded = Math.round(Number(value) * 10) / 10;

  return (
    <div className="flex w-full items-center">
      <Stars value={value} />
      {count !== undefined && (
        <span className="ml-auto text-xs text-navy/70">
          {rounded} ({count} {ratingsLabel(count)})
        </span>
      )}
    </div>
  );
}
