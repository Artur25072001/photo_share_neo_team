export default function Tag({ children }: { children: string }) {
  return <span className="text-xs text-primary-start/80">#{children}</span>;
}