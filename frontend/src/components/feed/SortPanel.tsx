// Сортування буде підключено, коли бекенд отримає пошук і фільтри (MVP2)
export type PhotoSort = "newest" | "oldest" | "rating";

const options: { value: PhotoSort; label: string }[] = [
  { value: "newest", label: "Спочатку нові" },
  { value: "oldest", label: "Спочатку старі" },
  { value: "rating", label: "За рейтингом" },
];

interface SortPanelProps {
  value: PhotoSort;
  onChange: (sort: PhotoSort) => void;
  onClose: () => void;
}

export default function SortPanel({ value, onChange, onClose }: SortPanelProps) {
  return (
    <div className="flex flex-col gap-1 text-sm">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => {
            onChange(o.value);
            onClose();
          }}
          className={`rounded-lg px-3 py-2 text-left transition hover:bg-primary-start/10 ${
            o.value === value ? "bg-primary-start/10 font-semibold text-primary-end" : "text-navy"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
