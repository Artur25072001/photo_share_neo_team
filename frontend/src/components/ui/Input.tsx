import { useState, type InputHTMLAttributes } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

export default function Input({ label, error, id, type, ...rest }: InputProps) {
  const [show, setShow] = useState(false);
  const isPassword = type === "password";

  return (
    <div className="flex flex-col">
      <label htmlFor={id} className="font-poppins text-base leading-[22px] text-navy">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={isPassword && show ? "text" : type}
          className={`h-12 w-full rounded-lg border bg-transparent px-3 font-poppins text-base text-navy outline-none
            placeholder:text-primary-start/80 focus:border-pressed
            ${isPassword ? "pr-11" : ""}
            ${error ? "border-danger" : "border-primary-end"}`}
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? "Сховати пароль" : "Показати пароль"}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-primary-end"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
              {!show && <line x1="3" y1="3" x2="21" y2="21" />}
            </svg>
          </button>
        )}
      </div>
      {error && <span className="mt-1 text-xs text-danger">{error}</span>}
    </div>
  );
}