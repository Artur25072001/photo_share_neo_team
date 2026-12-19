import { useState, type KeyboardEvent } from "react";

export const MAX_TAGS = 5;
// Формат тегів на бекенді: літери, цифри, _ або -, 1-50 символів
const TAG_RE = /^[\p{L}\p{N}_-]{1,50}$/u;

interface TagInputProps {
  value: string[];
  onChange: (tags: string[]) => void;
  error?: string;
}

export default function TagInput({ value, onChange, error }: TagInputProps) {
  const [draft, setDraft] = useState("");
  const [localError, setLocalError] = useState("");
  const full = value.length >= MAX_TAGS;

  function add() {
    const tag = draft.trim().replace(/^#/, "").toLowerCase();
    if (!tag) return;
    if (value.length >= MAX_TAGS) {
      setLocalError(`Максимум ${MAX_TAGS} тегів`);
      return;
    }
    if (!TAG_RE.test(tag)) {
      setLocalError("Тег: літери, цифри, _ або - (до 50 символів)");
      return;
    }
    if (value.includes(tag)) {
      setLocalError("Такий тег уже додано");
      return;
    }
    onChange([...value, tag]);
    setDraft("");
    setLocalError("");
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === "," || e.key === " ") {
      e.preventDefault();
      add();
    } else if (e.key === "Backspace" && !draft && value.length > 0) {
      onChange(value.slice(0, -1));
    }
  }

  const message = localError || error;

  return (
    <div className="flex flex-col gap-1">
      <span className="text-base leading-[22px] text-navy">Теги</span>
      <div
        className={`flex min-h-12 flex-wrap items-center gap-2 rounded-lg border px-3 py-2 ${
          message ? "border-danger" : "border-primary-end"
        }`}
      >
        {value.map((tag) => (
          <span
            key={tag}
            className="flex items-center gap-1 rounded-full bg-navy/70 px-3 py-1 text-xs text-white"
          >
            #{tag}
            <button
              type="button"
              aria-label={`Видалити тег ${tag}`}
              onClick={() => onChange(value.filter((t) => t !== tag))}
              className="ml-1 leading-none hover:text-danger"
            >
              ×
            </button>
          </span>
        ))}
        <input
          value={draft}
          disabled={full}
          onChange={(e) => {
            setDraft(e.target.value);
            setLocalError("");
          }}
          onKeyDown={handleKeyDown}
          onBlur={add}
          placeholder={full ? "Досягнуто ліміту тегів" : "Введіть тег # і натисніть Enter"}
          className="min-w-40 flex-1 bg-transparent text-sm text-navy outline-none placeholder:text-primary-start/70 disabled:cursor-not-allowed"
        />
      </div>
      <div className="flex justify-between text-xs">
        <span className="text-danger">{message}</span>
        <span className="text-navy/60">
          {value.length}/{MAX_TAGS}
        </span>
      </div>
    </div>
  );
}
