import { useEffect, useState } from "react";
import PhotoCard from "../common/PhotoCard";
import Pagination from "../common/Pagination";
import Loader from "../ui/Loader";
import ErrorMessage from "../ui/ErrorMessage";
import { fetchPhotos } from "../../api/photos";
import { ApiError } from "../../api/client";
import type { Photo } from "../../api/types";

const LIMIT = 9;

const iconProps = {
  width: 18,
  height: 18,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export default function PhotoFeed() {
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);

  const [photos, setPhotos] = useState<Photo[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError("");

    fetchPhotos(page, LIMIT)
      .then((result) => {
        if (ignore) return;
        setPhotos(result.items);
        setTotalPages(Math.max(1, result.meta.totalPages));
      })
      .catch((err) => {
        if (ignore) return;
        setError(err instanceof ApiError ? err.message : "Не вдалося завантажити світлини.");
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [page]);

  // Бекенд поки не вміє шукати (це MVP2), тому шукаємо серед світлин поточної сторінки
  const term = searchInput.trim().toLowerCase().replace(/^#/, "");
  const visible = term
    ? photos.filter(
        (p) =>
          (p.description ?? "").toLowerCase().includes(term) ||
          p.author.name.toLowerCase().includes(term) ||
          p.tags.some((t) => t.name.includes(term))
      )
    : photos;

  function changePage(next: number) {
    setPage(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div>
      <div className="mb-6">
        <div className="relative w-full max-w-xs">
          <svg {...iconProps} className="absolute left-3 top-1/2 -translate-y-1/2 text-primary-end">
            <circle cx="11" cy="11" r="7" />
            <line x1="21" y1="21" x2="16.5" y2="16.5" />
          </svg>
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Пошук"
            className="h-10 w-full rounded-lg border border-primary-end bg-white/60 pl-10 pr-3 text-sm text-navy outline-none placeholder:text-primary-start/70 focus:border-pressed"
          />
        </div>
      </div>

      {loading && <Loader />}
      {!loading && error && <ErrorMessage message={error} />}
      {!loading && !error && visible.length === 0 && (
        <p className="py-12 text-center text-navy/70">
          {term
            ? "Нічого не знайдено на цій сторінці. Спробуйте інший запит."
            : "Світлин поки немає."}
        </p>
      )}

      {!loading && !error && visible.length > 0 && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((photo) => (
            <PhotoCard key={photo.id} photo={photo} />
          ))}
        </div>
      )}

      {!loading && !error && (
        <Pagination page={page} totalPages={totalPages} onChange={changePage} />
      )}
    </div>
  );
}
