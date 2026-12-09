import type { InputHTMLAttributes } from 'react'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string
}

export default function Input({ label, error, id, ...rest }: InputProps) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm text-navy">
        {label}
      </label>
      <input
        id={id}
        className={`h-11 rounded-lg border bg-white/60 px-3 text-sm text-navy outline-none
          placeholder:text-primary-start/70 focus:border-pressed
          ${error ? 'border-danger' : 'border-primary-end'}`}
        {...rest}
      />
      {error && <span className="text-xs text-danger">{error}</span>}
    </div>
  )
}