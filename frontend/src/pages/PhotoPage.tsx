import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Comments from "../components/photo/Comments";
import Avatar from "../components/common/Avatar";
import Loader from "../components/ui/Loader";
import ErrorMessage from "../components/ui/ErrorMessage";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../api/client";
import { fetchPhoto } from "../api/photos";
import type { Photo } from "../api/types";

function formatDateTime(iso: string) {
  return new Date(iso)
    .toLocaleString("uk-UA", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
    .replace(",", "");
}

export default function PhotoPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [photo, setPhoto] = useState<Photo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError("");
    setNotFound(false);

    fetchPhoto(id)
      .then((result) => {
        if (!ignore) setPhoto(result);
      })
      .catch((err) => {
        if (ignore) return;
        // 400 приходить, коли id має неправильний формат
        if (err instanceof ApiError && (err.status === 404 || err.status === 400)) setNotFound(true);
        else setError(err instanceof ApiError ? err.message : "Не вдалося завантажити світлину.");
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [id]);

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

  const canEdit = !!user && (user.id === photo.author.id || user.role === "admin");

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
            src={photo.urls.full}
            alt={photo.description ?? "Світлина"}
            className="w-full rounded-lg object-cover"
          />

          <Link
            to={`/profile/${encodeURIComponent(photo.author.username)}`}
            className="flex items-center gap-3 hover:underline"
          >
            <Avatar name={photo.author.name} />
            <span className="font-heading font-semibold text-navy">{photo.author.name}</span>
            <span className="ml-auto text-xs text-navy/60">{formatDateTime(photo.createdAt)}</span>
          </Link>

          <p className="whitespace-pre-line break-words text-navy">
            {photo.description || "Опис відсутній."}
          </p>

          {photo.tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {photo.tags.map((tag) => (
                <span key={tag.id} className="rounded-full bg-navy/60 px-3 py-1 text-xs text-white">
                  #{tag.name}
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
