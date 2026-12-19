import { useState } from "react";
import { Link } from "react-router-dom";
import StarRating from "../common/StarRating";
import Loader from "../ui/Loader";
import ErrorMessage from "../ui/ErrorMessage";
import { useAuth } from "../../context/AuthContext";
import { ApiError } from "../../api/client";
import { deleteRating, fetchRatings, ratePhoto } from "../../api/ratings";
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

  async function handleRate(value: number) {
    if (!user || !canRate || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      await ratePhoto(photo.id, user, value);
      setRated(true);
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
    <section aria-labelledby="rating-title" className="flex flex-col gap-3">
      <h2 id="rating-title" className="font-heading text-lg font-semibold text-primary-end">
        Рейтинг
      </h2>

      {photo.ratingCount > 0 ? (
        <div className="max-w-xs">
          <StarRating value={photo.rating} count={photo.ratingCount} />
        </div>
      ) : (
        <p className="text-sm text-navy/60">Оцінок поки немає</p>
      )}

      {user ? (
        isOwn ? (
          <p className="text-sm text-navy/70">Ви не можете оцінювати власну світлину.</p>
        ) : rated ? (
          <p role="status" className="text-sm text-green-700">
            Дякуємо! Ваша оцінка збережена.
          </p>
        ) : (
          <div>
            <p className="mb-1 text-sm text-navy">Ваша оцінка:</p>
            <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  disabled={submitting}
                  aria-label={`Оцінити на ${n} з 5`}
                  onMouseEnter={() => setHover(n)}
                  onClick={() => handleRate(n)}
                  className={`text-3xl leading-none transition disabled:cursor-wait ${
                    n <= hover ? "text-navy" : "text-navy/25"
                  }`}
                >
                  ★
                </button>
              ))}
            </div>
          </div>
        )
      ) : (
        <p className="text-sm text-navy">
          <Link to="/auth?mode=login" className="text-primary-start underline">
            Увійдіть
          </Link>
          , щоб оцінити світлину.
        </p>
      )}

      {error && <ErrorMessage message={error} />}

      {isStaff && (
        <div className="mt-2">
          <button
            type="button"
            onClick={toggleList}
            aria-expanded={showList}
            className="text-sm text-primary-end underline"
          >
            {showList ? "Сховати оцінки користувачів" : "Оцінки користувачів"}
          </button>

          {showList && (
            <div className="mt-3">
              {listLoading && <Loader label="Завантаження оцінок..." />}
              {listError && <ErrorMessage message={listError} />}
              {!listLoading && !listError && ratings.length === 0 && (
                <p className="text-sm text-navy/60">Оцінок немає.</p>
              )}
              <ul className="flex flex-col gap-2">
                {ratings.map((r) => (
                  <li
                    key={r.id}
                    className="flex items-center justify-between gap-3 border-b border-navy/15 pb-2 text-sm text-navy"
                  >
                    <span>
                      <Link
                        to={`/profile/${encodeURIComponent(r.author.username)}`}
                        className="font-semibold hover:underline"
                      >
                        {r.author.name}
                      </Link>
                      <span className="ml-3">{"★".repeat(r.value)}</span>
                      <span className="ml-3 text-xs text-navy/60">{formatDate(r.createdAt)}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDelete(r.id)}
                      className="text-xs text-danger underline"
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
