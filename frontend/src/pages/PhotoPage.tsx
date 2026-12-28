import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Comments from "../components/photo/Comments";
import RatingBlock from "../components/photo/RatingBlock";
import LinksBlock from "../components/photo/LinksBlock";
import Avatar from "../components/common/Avatar";
import Button from "../components/ui/Button";
import Loader from "../components/ui/Loader";
import ErrorMessage from "../components/ui/ErrorMessage";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../api/client";
import { deletePhoto, fetchPhoto, updatePhoto } from "../api/photos";
import { setUserActive } from "../api/users";
import type { Photo } from "../api/types";

const MAX_DESCRIPTION = 1000;

const iconProps = {
  width: 22,
  height: 22,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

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

function PhotoView({ id }: { id: string }) {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [photo, setPhoto] = useState<Photo | null>(null);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [draftError, setDraftError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [linksOpen, setLinksOpen] = useState(false);

  // reloadKey змінюється, коли треба тихо оновити світлину (наприклад, після оцінки)
  useEffect(() => {
    let ignore = false;

    fetchPhoto(id)
      .then((result) => {
        if (ignore) return;
        setPhoto(result);
        setError("");
      })
      .catch((err) => {
        if (ignore) return;
        // 400 приходить, коли id має неправильний формат
        if (err instanceof ApiError && (err.status === 404 || err.status === 400)) setNotFound(true);
        else setError(err instanceof ApiError ? err.message : "Не вдалося завантажити світлину.");
      });

    return () => {
      ignore = true;
    };
  }, [id, reloadKey]);

  function startEdit() {
    if (!photo) return;
    setDraft(photo.description ?? "");
    setDraftError("");
    setActionError("");
    setEditing(true);
  }

  async function handleSave() {
    if (!photo) return;
    const value = draft.trim();
    if (!value) {
      setDraftError("Додайте опис світлини");
      return;
    }
    if (value.length > MAX_DESCRIPTION) {
      setDraftError(`Максимум ${MAX_DESCRIPTION} символів`);
      return;
    }

    setSaving(true);
    setDraftError("");
    try {
      const updated = await updatePhoto(photo.id, value);
      setPhoto(updated);
      setEditing(false);
    } catch (err) {
      setDraftError(err instanceof ApiError ? err.message : "Не вдалося зберегти опис.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!photo) return;
    if (!window.confirm("Видалити світлину? Цю дію не можна скасувати.")) return;

    setDeleting(true);
    setActionError("");
    try {
      await deletePhoto(photo.id);
      navigate("/home");
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Не вдалося видалити світлину.");
      setDeleting(false);
    }
  }

  async function handleBanAuthor() {
    if (!photo) return;
    if (!window.confirm(`Заблокувати користувача ${photo.author.name}?`)) return;

    setActionError("");
    setNotice("");
    try {
      await setUserActive(photo.author.id, false);
      setNotice(`Користувача ${photo.author.name} заблоковано.`);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Не вдалося заблокувати користувача.");
    }
  }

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

  if (!photo) {
    return error ? (
      <div className="mx-auto max-w-300 px-4 py-10 md:px-8">
        <ErrorMessage message={error} />
      </div>
    ) : (
      <Loader />
    );
  }

  const isAdmin = user?.role === "admin";
  const canManage = !!user && (user.id === photo.author.id || isAdmin);
  const canBanAuthor = isAdmin && user?.id !== photo.author.id;

  return (
    <div className="mx-auto max-w-300 px-4 pb-12 md:px-8">
      <div className="grid gap-x-12 lg:grid-cols-2">
        <div className="flex items-center justify-between gap-3 border-b border-navy/20 py-4 lg:border-b-0">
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

          {canManage && !editing && (
            <button
              type="button"
              onClick={startEdit}
              className="flex items-center gap-2 text-sm text-primary-end hover:underline"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
              </svg>
              Редагувати Світлину
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        <section className="flex flex-col gap-4">
          <img
            src={photo.urls.full}
            alt={photo.description ?? "Світлина"}
            className="aspect-square w-full rounded-lg object-cover"
          />

          <Link
            to={`/profile/${encodeURIComponent(photo.author.username)}`}
            className="flex items-center gap-3 hover:underline"
          >
            <Avatar name={photo.author.name} />
            <span className="font-heading font-semibold text-navy">{photo.author.name}</span>
            <span className="ml-auto text-xs text-navy/60">{formatDateTime(photo.createdAt)}</span>
          </Link>

          {/* Як у макеті: ліворуч значок QR-коду, праворуч рейтинг */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <button
              type="button"
              onClick={() => setLinksOpen((open) => !open)}
              aria-expanded={linksOpen}
              className="flex items-center gap-2 text-sm text-primary-end hover:underline"
            >
              <svg {...iconProps} width={26} height={26}>
                <rect x="3" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="3" width="7" height="7" rx="1" />
                <rect x="3" y="14" width="7" height="7" rx="1" />
                <path d="M14 14h3v3h-3zM20 14v3M14 20h3M20 20h1" />
              </svg>
              Посилання та QR-код
            </button>
            <RatingBlock photo={photo} onChanged={() => setReloadKey((k) => k + 1)} />
          </div>

          {editing ? (
            <div className="flex flex-col gap-2">
              <label htmlFor="description" className="text-sm text-navy">
                Опис фото
              </label>
              <textarea
                id="description"
                rows={5}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                className={`w-full resize-none rounded-lg border bg-transparent px-3 py-3 text-base text-navy outline-none focus:border-pressed ${
                  draftError ? "border-danger" : "border-primary-end"
                }`}
              />
              <div className="flex justify-between text-xs">
                <span className="text-danger">{draftError}</span>
                <span className="text-navy/60">
                  {draft.length}/{MAX_DESCRIPTION}
                </span>
              </div>
              <div className="flex gap-3">
                <Button type="button" className="sm:w-48" disabled={saving} onClick={handleSave}>
                  {saving ? "Збереження..." : "Зберегти"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="sm:w-48"
                  disabled={saving}
                  onClick={() => setEditing(false)}
                >
                  Скасувати
                </Button>
              </div>
            </div>
          ) : (
            <p className="whitespace-pre-line break-words text-navy">
              {photo.description || "Опис відсутній."}
            </p>
          )}

          {photo.tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {photo.tags.map((tag) => (
                <Link
                  key={tag.id}
                  to={`/search?tag=${encodeURIComponent(tag.name)}`}
                  className="rounded-full bg-navy/60 px-3 py-1 text-xs text-white hover:bg-navy"
                >
                  #{tag.name}
                </Link>
              ))}
            </div>
          )}

          {linksOpen && <LinksBlock photoId={photo.id} />}
        </section>

        <section>
          <div className="mb-6 flex items-start justify-between gap-3">
            <h2 className="font-heading text-2xl font-bold uppercase text-navy md:text-3xl">
              Перегляд публікації
            </h2>
            <div className="flex shrink-0 items-center gap-3 pt-1">
              {canManage && (
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  aria-label="Видалити світлину"
                  title="Видалити світлину"
                  className="text-primary-end hover:text-danger disabled:opacity-50"
                >
                  <svg {...iconProps}>
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                    <path d="M10 11v6M14 11v6" />
                    <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                  </svg>
                </button>
              )}
              {canBanAuthor && (
                <button
                  type="button"
                  onClick={handleBanAuthor}
                  aria-label="Заблокувати автора світлини"
                  title="Заблокувати автора світлини"
                  className="text-danger hover:opacity-70"
                >
                  <svg {...iconProps}>
                    <circle cx="12" cy="12" r="9" />
                    <line x1="5.6" y1="5.6" x2="18.4" y2="18.4" />
                  </svg>
                </button>
              )}
            </div>
          </div>

          {actionError && (
            <div className="mb-4">
              <ErrorMessage message={actionError} />
            </div>
          )}
          {notice && (
            <p role="status" className="mb-4 text-sm text-green-700">
              {notice}
            </p>
          )}

          <Comments photoId={photo.id} />
        </section>
      </div>
    </div>
  );
}

export default function PhotoPage() {
  const { id = "" } = useParams();
  // key скидає весь стан при переході на іншу світлину
  return <PhotoView key={id} id={id} />;
}
