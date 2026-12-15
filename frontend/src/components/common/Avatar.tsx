interface AvatarProps {
  name: string;
  className?: string;
}

// Бекенд поки не зберігає аватари, тому показуємо першу літеру імені
export default function Avatar({ name, className = "h-10 w-10 text-sm" }: AvatarProps) {
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full bg-navy font-semibold text-white ${className}`}
    >
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}
