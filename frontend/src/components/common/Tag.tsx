export default function Tag({ children }: { children: string }) {
  return <span className="text-xs">#{children}</span>;
}