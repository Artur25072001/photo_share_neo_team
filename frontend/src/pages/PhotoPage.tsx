import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Comments from "../components/photo/Comments";
import StarRating from "../components/common/StarRating";
import Loader from "../components/ui/Loader";
import ErrorMessage from "../components/ui/ErrorMessage";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../api/client";
import { fetchPhoto, type PhotoDetails } from "../api/photos";

export default function PhotoPage() {
  const { id } = useParams();
  const photoId = Number(id);
  const navigate = useNavigate();
  const { user } = useAuth();

  const [photo, setPhoto] = useState<PhotoDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!Number.isInteger(photoId) || photoId <= 0) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    let ignore = false;
    setLoading(true);
    setError("");
    setNotFound(false);

    fetchPhoto(photoId)
      .then((result) => {
        if (!ignore) setPhoto(result);
      })
      .catch((err) => {
        if (ignore) return;
        if (err instanceof ApiError && err.status === 404) setNotFound(true);
        else setError(err instanceof ApiError ? err.message : "Не вдалося завантажити світлину.");
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [photoId]);

  if (loading) return <Loader />;

  if (notFound) {
    return (
      <div className="mx-auto max-w-300 px-4 py-16 text-center md:px-8">
        <p className="mb-4 text-lg text-navy">Світлину не знайдено.</p>
        <Link to="/home" className="text-primary-start underline">
          Повернутися до світлин
        </Link>
      </div>
    );
  }

  if (error || !photo) {
    return (
      <div className="mx-auto max-w-300 px-4 py-10 md:px-8">
        <ErrorMessage message={error || "Не вдалося завантажити світлину."} />
      </div>
    );
  }

  const canEdit =
    !!user && (user.username === photo.authorUsername || user.role === "admin");

  return (
    <div className="mx-auto max-w-300 px-4 pb-12 md:px-8">
      <div className="flex items-center justify-between border-b border-navy/20 py-4">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 font-heading text-lg font-semibold text-primary-start"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
          Назад
        </button>
        {canEdit && (
          <Link
            to={`/upload?photo=${photo.id}`}
            className="flex items-center gap-2 text-sm text-primary-end hover:underline"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
            </svg>
            Редагувати Світлину
          </Link>
        )}
      </div>

      <div className="grid gap-8 py-6 lg:grid-cols-2 lg:gap-12">
        <section className="flex flex-col gap-4">
          <img
            src={photo.imageUrl}
            alt={photo.title}
            className="aspect-square w-full rounded-lg object-cover"
          />

          <div className="flex items-center gap-3">
            <img
              src={photo.avatarUrl}
              alt={photo.author}
              className="h-10 w-10 rounded-full object-cover"
            />
            {photo.authorUsername ? (
              <Link
                to={`/profile/${encodeURIComponent(photo.authorUsername)}`}
                className="font-heading font-semibold text-navy hover:underline"
              >
                {photo.author}
              </Link>
            ) : (
              <span className="font-heading font-semibold text-navy">{photo.author}</span>
            )}
            {photo.location && (
              <span className="ml-auto text-sm text-navy">{photo.location}</span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="font-heading text-xl font-bold italic text-primary-end">
              {photo.title}
            </h1>
            <div className="w-48">
              <StarRating value={photo.rating} count={photo.ratingCount} />
            </div>
          </div>

          <p className="whitespace-pre-line break-words text-navy">{photo.description}</p>

          {photo.tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {photo.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-navy/60 px-3 py-1 text-xs text-white"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-6 font-heading text-2xl font-bold uppercase text-navy md:text-3xl">
            Перегляд публікації
          </h2>
          <Comments photoId={photo.id} />
        </section>
      </div>
    </div>
  );
}