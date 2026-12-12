export default function Loader({ label = "Завантаження..." }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-8 text-navy" role="status">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-primary-start border-t-transparent" />
      <span className="text-sm">{label}</span>
    </div>
  );
}