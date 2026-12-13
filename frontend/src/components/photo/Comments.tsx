import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import Loader from "../ui/Loader";
import ErrorMessage from "../ui/ErrorMessage";
import Button from "../ui/Button";
import { useAuth } from "../../context/AuthContext";
import { ApiError } from "../../api/client";
import {
  addComment,
  deleteComment,
  fetchComments,
  updateComment,
  type Comment,
} from "../../api/comments";

const MAX = 500;

const roleLabels = {
  user: "",
  moderator: "Модератор",
  admin: "Адміністратор",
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

function errorText(err: unknown, fallback: string) {
  return err instanceof ApiError ? err.message : fallback;
}

function Avatar({ name, src }: { name: string; src?: string }) {
  return src ? (
    <img src={src} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
  ) : (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-navy text-sm font-semibold text-white">
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

export default function Comments({ photoId }: { photoId: number }) {
  const { user } = useAuth();
  const isStaff = user?.role === "admin" || user?.role === "moderator";

  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [text, setText] = useState("");
  const [textError, setTextError] = useState("");
  const [posting, setPosting] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editText, setEditText] = useState("");
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError("");

    fetchComments(photoId)
      .then((result) => {
        if (!ignore) setComments(result);
      })
      .catch((err) => {
        if (!ignore) setError(errorText(err, "Не вдалося завантажити коментарі."));
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [photoId]);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setActionError("");

    const value = text.trim();
    if (!value) {
      setTextError("Введіть текст коментаря");
      return;
    }
    if (value.length > MAX) {
      setTextError(`Максимум ${MAX} символів`);
      return;
    }
    setTextError("");

    setPosting(true);
    try {
      const created = await addComment(photoId, user, value);
      setComments((prev) => [created, ...prev]);
      setText("");
    } catch (err) {
      setActionError(errorText(err, "Не вдалося додати коментар."));
    } finally {
      setPosting(false);
    }
  }

  function startEdit(comment: Comment) {
    setEditingId(comment.id);
    setEditText(comment.text);
    setActionError("");
  }

  async function handleSave(id: number) {
    const value = editText.trim();
    if (!value || value.length > MAX) {
      setActionError(value ? `Максимум ${MAX} символів` : "Коментар не може бути порожнім");
      return;
    }

    setSaving(true);
    setActionError("");
    try {
      const updated = await updateComment(photoId, id, value);
      setComments((prev) => prev.map((c) => (c.id === id ? updated : c)));
      setEditingId(null);
    } catch (err) {
      setActionError(errorText(err, "Не вдалося зберегти коментар."));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm("Видалити коментар?")) return;
    setActionError("");
    try {
      await deleteComment(photoId, id);
      setComments((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      setActionError(errorText(err, "Не вдалося видалити коментар."));
    }
  }

  return (
    <div>
      <h2 className="mb-3 font-heading text-xl font-semibold text-primary-start">
        Залишити Коментар
      </h2>

      {user ? (
        <form onSubmit={handleAdd} noValidate className="mb-6">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            placeholder="Напишіть коментар..."
            className={`w-full resize-none rounded-lg border bg-transparent px-3 py-3 text-sm text-navy outline-none placeholder:text-primary-start/70 focus:border-pressed ${
              textError ? "border-danger" : "border-primary-end"
            }`}
          />
          <div className="mt-1 flex items-center justify-between gap-3">
            <span className="text-xs text-danger">{textError}</span>
            <span className="text-xs text-navy/60">
              {text.length}/{MAX}
            </span>
          </div>
          <Button type="submit" disabled={posting} className="mt-2 sm:w-48">
            {posting ? "Надсилання..." : "Надіслати"}
          </Button>
        </form>
      ) : (
        <p className="mb-6 text-sm text-navy">
          <Link to="/auth?mode=login" className="text-primary-start underline">
            Увійдіть
          </Link>
          , щоб залишити коментар.
        </p>
      )}

      {actionError && (
        <div className="mb-4">
          <ErrorMessage message={actionError} />
        </div>
      )}
      {loading && <Loader label="Завантаження коментарів..." />}
      {!loading && error && <ErrorMessage message={error} />}
      {!loading && !error && comments.length === 0 && (
        <p className="py-6 text-center text-sm text-navy/70">
          Коментарів поки немає. Будьте першим!
        </p>
      )}

      {!loading && !error && comments.length > 0 && (
        <ul className="flex flex-col gap-4">
          {comments.map((c) => {
            const isOwn = !!user && user.username === c.author.username;
            const edited = c.updatedAt !== c.createdAt;

            if (c.author.banned) {
              return (
                <li key={c.id} className="rounded-lg bg-[#e9efff] p-4">
                  <p className="text-right text-xs text-primary-start/80">
                    Користувач заблокований
                  </p>
                  <div className="flex items-center gap-3">
                    <Avatar name={c.author.name} src={c.author.avatarUrl} />
                    <div>
                      <p className="font-heading font-semibold text-primary-end">
                        {c.author.name}
                      </p>
                      <p className="text-xs text-navy/60">{formatDateTime(c.createdAt)}</p>
                    </div>
                  </div>
                  <p className="mt-3 text-sm text-navy/70">Цей коментар недоступний</p>
                </li>
              );
            }

            return (
              <li key={c.id} className="border-b border-navy/15 pb-4">
                <div className="flex items-start gap-3">
                  <Avatar name={c.author.name} src={c.author.avatarUrl} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <Link
                        to={`/profile/${encodeURIComponent(c.author.username)}`}
                        className="font-heading font-semibold text-primary-end hover:underline"
                      >
                        {c.author.name}
                      </Link>
                      {roleLabels[c.author.role] && (
                        <span className="text-xs text-primary-start">
                          {roleLabels[c.author.role]}
                        </span>
                      )}
                      <span className="text-xs text-navy/60">{formatDateTime(c.createdAt)}</span>
                    </div>

                    {editingId === c.id ? (
                      <div className="mt-2">
                        <textarea
                          value={editText}
                          onChange={(e) => setEditText(e.target.value)}
                          rows={3}
                          className="w-full resize-none rounded-lg border border-primary-end bg-transparent px-3 py-2 text-sm text-navy outline-none focus:border-pressed"
                        />
                        <div className="mt-2 flex gap-2">
                          <Button
                            type="button"
                            className="w-32"
                            disabled={saving}
                            onClick={() => handleSave(c.id)}
                          >
                            {saving ? "..." : "Зберегти"}
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            className="w-32"
                            disabled={saving}
                            onClick={() => setEditingId(null)}
                          >
                            Скасувати
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <p className="mt-2 whitespace-pre-line break-words text-sm text-navy">
                        {c.text}
                      </p>
                    )}

                    {edited && editingId !== c.id && (
                      <p className="mt-1 text-right text-xs text-navy/50">
                        змінено {formatDateTime(c.updatedAt)}
                      </p>
                    )}
                  </div>

                  {editingId !== c.id && (
                    <div className="flex shrink-0 gap-2">
                      {isOwn && (
                        <button
                          type="button"
                          aria-label="Редагувати коментар"
                          onClick={() => startEdit(c)}
                          className="text-primary-end hover:text-pressed"
                        >
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M12 20h9" />
                            <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
                          </svg>
                        </button>
                      )}
                      {isStaff && (
                        <button
                          type="button"
                          aria-label="Видалити коментар"
                          onClick={() => handleDelete(c.id)}
                          className="text-primary-end hover:text-danger"
                        >
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="3 6 5 6 21 6" />
                            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                            <path d="M10 11v6M14 11v6" />
                            <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                          </svg>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}