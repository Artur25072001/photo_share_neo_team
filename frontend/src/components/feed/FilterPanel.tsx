import { useState } from "react";

export interface Filters {
  date: string;
  minRating: number;
}

interface FilterPanelProps {
  value: Filters;
  onApply: (filters: Filters) => void;
  onClose: () => void;
}

export default function FilterPanel({ value, onApply, onClose }: FilterPanelProps) {
  const [draft, setDraft] = useState<Filters>(value);
  const changed = draft.date !== value.date || draft.minRating !== value.minRating;

  function apply() {
    onApply(draft);
    onClose();
  }

  function reset() {
    onApply({ date: "", minRating: 0 });
    onClose();
  }

  return (
    <div className="flex flex-col gap-4 text-sm text-navy">
      <div className="flex flex-col gap-1">
        <label htmlFor="filter-date" className="font-medium">
          За датою публікації
        </label>
        <input
          id="filter-date"
          type="date"
          value={draft.date}
          onChange={(e) => setDraft({ ...draft, date: e.target.value })}
          className="h-10 rounded-lg border border-primary-end bg-transparent px-3 text-navy outline-none focus:border-pressed"
        />
      </div>

      <div className="flex flex-col gap-1">
        <span className="font-medium">За рейтингом (від)</span>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              aria-label={`Від ${n} зірок`}
              onClick={() => setDraft({ ...draft, minRating: draft.minRating === n ? 0 : n })}
              className={`text-2xl leading-none ${n <= draft.minRating ? "text-navy" : "text-navy/25"}`}
            >
              ★
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={reset}
          className="h-10 flex-1 rounded-lg border border-primary-start text-primary-end hover:bg-primary-start/10"
        >
          Скинути
        </button>
        <button
          type="button"
          onClick={apply}
          disabled={!changed}
          className="h-10 flex-1 rounded-lg bg-linear-to-r from-primary-start to-primary-end text-white hover:brightness-110 disabled:cursor-not-allowed disabled:bg-disabled disabled:bg-none"
        >
          Застосувати
        </button>
      </div>
    </div>
  );
}