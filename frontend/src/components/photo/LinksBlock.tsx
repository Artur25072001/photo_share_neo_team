import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../ui/Button";
import Loader from "../ui/Loader";
import ErrorMessage from "../ui/ErrorMessage";
import { useAuth } from "../../context/AuthContext";
import { ApiError } from "../../api/client";
import { TRANSFORMATIONS, createLink, fetchLinks } from "../../api/links";
import type { TransformationName, TransformedLink } from "../../api/types";

function labelOf(transformation: string) {
  const found = TRANSFORMATIONS.find((t) => t.value === transformation);
  return found ? `${found.label} (${found.hint})` : transformation;
}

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

export default function LinksBlock({ photoId }: { photoId: string }) {
  const { user } = useAuth();

  const [links, setLinks] = useState<TransformedLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selected, setSelected] = useState<TransformationName>("full");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    fetchLinks(photoId)
      .then((result) => {
        if (!ignore) setLinks(result);
      })
      .catch((err) => {
        if (!ignore) setError(err instanceof ApiError ? err.message : "Не вдалося завантажити посилання.");
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [photoId]);

  async function handleCreate() {
    setCreating(true);
    setCreateError("");
    try {
      const link = await createLink(photoId, selected);
      setLinks((prev) => [link, ...prev]);
    } catch (err) {
      setCreateError(err instanceof ApiError ? err.message : "Не вдалося створити посилання.");
    } finally {
      setCreating(false);
    }
  }

  async function handleCopy(link: TransformedLink) {
    try {
      await navigator.clipboard.writeText(link.url);
      setCopiedId(link.id);
      setTimeout(() => setCopiedId((current) => (current === link.id ? null : current)), 2000);
    } catch {
      setCreateError("Не вдалося скопіювати. Виділіть посилання й скопіюйте вручну.");
    }
  }

  return (
    <section aria-labelledby="links-title" className="flex flex-col gap-3">
      <h2 id="links-title" className="font-heading text-lg font-semibold text-primary-end">
        Посилання та QR-код
      </h2>

      {user ? (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Розмір зображення">
            {TRANSFORMATIONS.map((t) => (
              <button
                key={t.value}
                type="button"
                role="radio"
                aria-checked={selected === t.value}
                onClick={() => setSelected(t.value)}
                className={`rounded-lg border px-3 py-2 text-left text-sm ${
                  selected === t.value
                    ? "border-primary-end bg-primary-start/15 text-primary-end"
                    : "border-primary-start/40 text-navy hover:bg-primary-start/10"
                }`}
              >
                <span className="block font-semibold">{t.label}</span>
                <span className="text-xs text-navy/60">{t.hint}</span>
              </button>
            ))}
          </div>
          <Button type="button" className="sm:w-64" disabled={creating} onClick={handleCreate}>
            {creating ? "Створення..." : "Створити посилання"}
          </Button>
        </div>
      ) : (
        <p className="text-sm text-navy">
          <Link to="/auth?mode=login" className="text-primary-start underline">
            Увійдіть
          </Link>
          , щоб створити посилання з QR-кодом.
        </p>
      )}

      {createError && <ErrorMessage message={createError} />}
      {loading && <Loader label="Завантаження посилань..." />}
      {!loading && error && <ErrorMessage message={error} />}
      {!loading && !error && links.length === 0 && (
        <p className="text-sm text-navy/60">Посилань поки немає.</p>
      )}

      <ul className="flex flex-col gap-4">
        {links.map((link) => (
          <li
            key={link.id}
            className="flex flex-col gap-3 rounded-lg border border-primary-start/30 bg-[#e9efff] p-3 sm:flex-row sm:items-center"
          >
            <img
              src={link.qrCode}
              alt={`QR-код: ${labelOf(link.transformation)}`}
              className="h-32 w-32 shrink-0 rounded bg-white p-1"
            />
            <div className="min-w-0 flex-1 text-sm text-navy">
              <p className="font-semibold">{labelOf(link.transformation)}</p>
              <p className="text-xs text-navy/60">{formatDateTime(link.createdAt)}</p>
              <a
                href={link.url}
                target="_blank"
                rel="noreferrer"
                className="mt-1 block truncate text-primary-start underline"
              >
                {link.url}
              </a>
              <button
                type="button"
                onClick={() => handleCopy(link)}
                className="mt-2 text-xs text-primary-end underline"
              >
                {copiedId === link.id ? "Скопійовано!" : "Копіювати посилання"}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
