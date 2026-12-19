interface StarRatingProps {
  value: number;
  count?: number;
}

export default function StarRating({ value, count }: StarRatingProps) {
  const rounded = Math.round(Number(value) * 10) / 10;
  const percent = (Math.min(Math.max(rounded, 0), 5) / 5) * 100;

  return (
    <div className="flex w-full items-center">
      <div className="relative inline-block text-base leading-none" aria-label={`Рейтинг ${rounded} з 5`}>
        <span className="text-navy/20">★★★★★</span>
        <span
          className="absolute left-0 top-0 overflow-hidden whitespace-nowrap text-navy"
          style={{ width: `${percent}%` }}
        >
          ★★★★★
        </span>
      </div>
      {count !== undefined && (
        <span className="ml-auto text-xs text-navy/70">
          {rounded} ({count} оцінок)
        </span>
      )}
    </div>
  );
}
