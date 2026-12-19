import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PhotoCard from "../common/PhotoCard";
import Pagination from "../common/Pagination";
import Loader from "../ui/Loader";
import ErrorMessage from "../ui/ErrorMessage";
import { fetchPhotos } from "../../api/photos";
import { ApiError } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { useDebounce } from "../../hooks/useDebounce";
import type { Photo, PhotoSort, SortOrder } from "../../api/types";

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

const fieldClass =
  "h-10 w-full rounded-lg border border-primary-end bg-white/60 px-3 text-sm text-navy outline-none placeholder:text-primary-start/70 focus:border-pressed";

interface PhotoFeedProps {
  /** Розширений режим для SearchPage: теги, сортування, фільтр за автором */
  advanced?: boolean;
  initial?: { search?: string; tag?: string };
}

export default function PhotoFeed({ advanced = false, initial }: PhotoFeedProps) {
  const { user } = useAuth();
  const isStaff = user?.role === "admin" || user?.role === "moderator";

  const [searchInput, setSearchInput] = useState(initial?.search ?? "");
  const [tagInput, setTagInput] = useState(initial?.tag ?? "");
  const [authorInput, setAuthorInput] = useState("");
  const [sort, setSort] = useState<PhotoSort>("date");
  const [order, setOrder] = useState<SortOrder>("desc");
  const [page, setPage] = useState(1);

  const search = useDebounce(searchInput.trim());
  const tag = useDebounce(tagInput.trim());
  const author = useDebounce(authorInput.trim());

  const [photos, setPhotos] = useState<Photo[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError("");

    fetchPhotos({
      page,
      limit: LIMIT,
      search,
      tag: advanced ? tag : "",
      author: advanced && isStaff ? author : "",
      sort: advanced ? sort : undefined,
      order: advanced ? order : undefined,
    })
      .then((result) => {
        if (ignore) return;
        setPhotos(result.items);
        setTotal(result.meta.total);
        setTotalPages(Math.max(1, result.meta.totalPages));
      })
      .catch((err) => {
        if (ignore) return;
        setPhotos([]);
        setError(err instanceof ApiError ? err.message : "Не вдалося завантажити світлини.");
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [page, search, tag, author, sort, order, advanced, isStaff]);

  function changePage(next: number) {
    setPage(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const filtersUsed = !!(search || tag || author);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end gap-4">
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
            placeholder={advanced ? "Ключове слово" : "Пошук"}
            aria-label="Пошук"
            className={`${fieldClass} pl-10`}
          />
        </div>

        {advanced && (
          <>
            <div className="w-full max-w-[11rem]">
              <input
                type="search"
                value={tagInput}
                onChange={(e) => {
                  setTagInput(e.target.value);
                  setPage(1);
                }}
                placeholder="Тег"
                aria-label="Тег"
                className={fieldClass}
              />
            </div>

            {isStaff && (
              <div className="w-full max-w-[11rem]">
                <input
                  type="search"
                  value={authorInput}
                  onChange={(e) => {
                    setAuthorInput(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Автор (username)"
                  aria-label="Автор"
                  className={fieldClass}
                />
              </div>
            )}

            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value as PhotoSort);
                setPage(1);
              }}
              aria-label="Сортувати за"
              className={`${fieldClass} w-auto`}
            >
              <option value="date">За датою</option>
              <option value="rating">За рейтингом</option>
            </select>

            <select
              value={order}
              onChange={(e) => {
                setOrder(e.target.value as SortOrder);
                setPage(1);
              }}
              aria-label="Порядок"
              className={`${fieldClass} w-auto`}
            >
              <option value="desc">Спочатку найновіші / найвищі</option>
              <option value="asc">Спочатку найстаріші / найнижчі</option>
            </select>
          </>
        )}

        {!advanced && user && (
          <Link to="/search" className="text-sm text-primary-end underline">
            Розширений пошук
          </Link>
        )}
      </div>

      {advanced && !loading && !error && (
        <p className="mb-4 text-sm text-navy/70">Знайдено світлин: {total}</p>
      )}

      {loading && <Loader />}
      {!loading && error && <ErrorMessage message={error} />}
      {!loading && !error && photos.length === 0 && (
        <p className="py-12 text-center text-navy/70">
          {filtersUsed ? "Нічого не знайдено. Спробуйте змінити пошук." : "Світлин поки немає."}
        </p>
      )}

      {!loading && !error && photos.length > 0 && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {photos.map((photo) => (
            <PhotoCard key={photo.id} photo={photo} />
          ))}
        </div>
      )}

      {!loading && !error && photos.length > 0 && (
        <Pagination page={page} totalPages={totalPages} onChange={changePage} />
      )}
    </div>
  );
}
