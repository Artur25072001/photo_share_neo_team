import Button from "../ui/Button";

interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}

export default function Pagination({ page, totalPages, onChange }: PaginationProps) {
  return (
    <div className="mt-10 flex justify-center gap-4">
      <Button
        variant="outline"
        className="w-36 sm:w-44"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        ← Назад
      </Button>
      <Button
        className="w-36 sm:w-44"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        Далі →
      </Button>
    </div>
  );
}