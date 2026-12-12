import { useEffect, useState } from "react";
import PhotoCard, { type Photo } from "../common/PhotoCard";
import Pagination from "../common/Pagination";
import Popover from "../common/Popover";
import Loader from "../ui/Loader";
import ErrorMessage from "../ui/ErrorMessage";
import FilterPanel, { type Filters } from "./FilterPanel";
import SortPanel from "./SortPanel";
import { fetchPhotos, type PhotoSort } from "../../api/photos";
import { ApiError } from "../../api/client";
import { useDebounce } from "../../hooks/useDebounce";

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
  const search = useDebounce(searchInput.trim());
  const [filters, setFilters] = useState<Filters>({ date: "", minRating: 0 });
  const [sort, setSort] = useState<PhotoSort>("newest");
  const [page, setPage] = useState(1);

  const [photos, setPhotos] = useState<Photo[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError("");

    fetchPhotos({ page, limit: LIMIT, search, ...filters, sort })
      .then((result) => {
        if (ignore) return;
        setPhotos(result.items);
        setTotal(result.total);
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
  }, [page, search, filters, sort]);

  const totalPages = Math.max(1, Math.ceil(total / LIMIT));
  const filtersActive = filters.date !== "" || filters.minRating > 0;

  function changePage(next: number) {
    setPage(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-4">
        <div className="relative w-full max-w-xs">
          <svg {...iconProps} className="absolute left-3 top-1/2 -translate-y-1/2 text-primary-end">
            <circle cx="11" cy="11" r="7" />
            <line x1="21" y1="21" x2="16.5" y2="16.5" />
          </svg>
          <input
            type="search"
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setPage(1);
            }}
            placeholder="Пошук"
            className="h-10 w-full rounded-lg border border-primary-end bg-white/60 pl-10 pr-3 text-sm text-navy outline-none placeholder:text-primary-start/70 focus:border-pressed"
          />
        </div>

        <div className="flex gap-3">
          <Popover
            label="Фільтри"
            active={filtersActive}
            icon={
              <svg {...iconProps}>
                <path d="M3 4h18l-7 8v6l-4 2v-8z" />
              </svg>
            }
          >
            {(close) => (
              <FilterPanel
                value={filters}
                onApply={(f) => {
                  setFilters(f);
                  setPage(1);
                }}
                onClose={close}
              />
            )}
          </Popover>

          <Popover
            label="Сортування"
            icon={
              <svg {...iconProps}>
                <line x1="4" y1="6" x2="20" y2="6" />
                <line x1="4" y1="12" x2="14" y2="12" />
                <line x1="4" y1="18" x2="9" y2="18" />
              </svg>
            }
          >
            {(close) => (
              <SortPanel
                value={sort}
                onChange={(s) => {
                  setSort(s);
                  setPage(1);
                }}
                onClose={close}
              />
            )}
          </Popover>
        </div>
      </div>

      {loading && <Loader />}
      {!loading && error && <ErrorMessage message={error} />}
      {!loading && !error && photos.length === 0 && (
        <p className="py-12 text-center text-navy/70">
          Нічого не знайдено. Спробуйте змінити пошук або фільтри.
        </p>
      )}

      {!loading && !error && photos.length > 0 && (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {photos.map((photo) => (
              <PhotoCard key={photo.id} photo={photo} />
            ))}
          </div>
          <Pagination page={page} totalPages={totalPages} onChange={changePage} />
        </>
      )}
    </div>
  );
}