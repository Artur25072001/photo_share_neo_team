import { useState } from "react";
import { Link } from "react-router-dom";
import { Stars } from "../common/StarRating";
import Loader from "../ui/Loader";
import ErrorMessage from "../ui/ErrorMessage";
import { useAuth } from "../../context/AuthContext";
import { ApiError } from "../../api/client";
import { deleteRating, fetchRatings, ratePhoto } from "../../api/ratings";
import { ratingsLabel } from "../../utils/plural";
import type { Photo, Rating } from "../../api/types";

interface RatingBlockProps {
  photo: Photo;
  /** Викликається після зміни оцінок, щоб сторінка оновила середній рейтинг */
  onChanged: () => void;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("uk-UA");
}

export default function RatingBlock({ photo, onChanged }: RatingBlockProps) {
  const { user } = useAuth();
  const isStaff = user?.role === "admin" || user?.role === "moderator";
  const isOwn = !!user && user.id === photo.author.id;

  const [hover, setHover] = useState(0);
  const [rated, setRated] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [showList, setShowList] = useState(false);
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState("");

  const canRate = !!user && !isOwn && !rated;
  const average = Math.round(Number(photo.rating) * 10) / 10;

  async function handleRate(value: number) {
    if (!user || !canRate || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      await ratePhoto(photo.id, user, value);
      setRated(true);
      setHover(0);
      onChanged();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) setRated(true);
      setError(err instanceof ApiError ? err.message : "Не вдалося зберегти оцінку.");
    } finally {
      setSubmitting(false);
    }
  }

  async function loadRatings() {
    setListLoading(true);
    setListError("");
    try {
      setRatings(await fetchRatings(photo.id));
    } catch (err) {
      setListError(err instanceof ApiError ? err.message : "Не вдалося завантажити оцінки.");
    } finally {
      setListLoading(false);
    }
  }

  async function toggleList() {
    const next = !showList;
    setShowList(next);
    if (next) await loadRatings();
  }

  async function handleDelete(id: string) {
    if (!window.confirm("Видалити цю оцінку?")) return;
    setListError("");
    try {
      await deleteRating(photo.id, id);
      setRatings((prev) => prev.filter((r) => r.id !== id));
      onChanged();
    } catch (err) {
      setListError(err instanceof ApiError ? err.message : "Не вдалося видалити оцінку.");
    }
  }

  return (
    <section aria-label="Рейтинг" className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-3">
        {/* Зірки показують середню оцінку; для користувача, який може оцінювати, вони клікабельні */}
        <div className="relative">
          <Stars value={hover || photo.rating} className="text-xl" />
          {canRate && (
            <div className="absolute inset-0 flex" onMouseLeave={() => setHover(0)}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  disabled={submitting}
                  aria-label={`Оцінити на ${n} з 5`}
                  onMouseEnter={() => setHover(n)}
                  onFocus={() => setHover(n)}
                  onBlur={() => setHover(0)}
                  onClick={() => handleRate(n)}
                  className="h-full flex-1 cursor-pointer disabled:cursor-wait"
                />
              ))}
            </div>
          )}
        </div>
        <span className="text-xs text-navy/70">
          {photo.ratingCount > 0
            ? `${average} (${photo.ratingCount} ${ratingsLabel(photo.ratingCount)})`
            : "Оцінок поки немає"}
        </span>
      </div>

      {user ? (
        isOwn ? (
          <p className="text-xs text-navy/60">Ви не можете оцінювати власну світлину.</p>
        ) : rated ? (
          <p role="status" className="text-xs text-green-700">
            Дякуємо! Ваша оцінка збережена.
          </p>
        ) : (
          <p className="text-xs text-navy/60">Наведіть на зірки й натисніть, щоб оцінити</p>
        )
      ) : (
        <p className="text-xs text-navy">
          <Link to="/auth?mode=login" className="text-primary-start underline">
            Увійдіть
          </Link>
          , щоб оцінити світлину.
        </p>
      )}

      {error && (
        <div className="w-72 max-w-full">
          <ErrorMessage message={error} />
        </div>
      )}

      {isStaff && (
        <div className="flex w-72 max-w-full flex-col items-end gap-2">
          <button
            type="button"
            onClick={toggleList}
            aria-expanded={showList}
            className="text-xs text-primary-end underline"
          >
            {showList ? "Сховати оцінки користувачів" : "Оцінки користувачів"}
          </button>

          {showList && (
            <div className="w-full">
              {listLoading && <Loader label="Завантаження оцінок..." />}
              {listError && <ErrorMessage message={listError} />}
              {!listLoading && !listError && ratings.length === 0 && (
                <p className="text-right text-xs text-navy/60">Оцінок немає.</p>
              )}
              <ul className="flex flex-col gap-2">
                {ratings.map((r) => (
                  <li
                    key={r.id}
                    className="flex items-center justify-between gap-3 border-b border-navy/15 pb-2 text-xs text-navy"
                  >
                    <span className="min-w-0 truncate">
                      <Link
                        to={`/profile/${encodeURIComponent(r.author.username)}`}
                        className="font-semibold hover:underline"
                      >
                        {r.author.name}
                      </Link>
                      <span className="ml-2">{"★".repeat(r.value)}</span>
                      <span className="ml-2 text-navy/60">{formatDate(r.createdAt)}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDelete(r.id)}
                      className="shrink-0 text-danger underline"
                    >
                      Видалити
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
