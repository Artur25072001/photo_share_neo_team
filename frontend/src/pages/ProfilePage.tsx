import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import PhotoCard from "../components/common/PhotoCard";
import Pagination from "../components/common/Pagination";
import Button from "../components/ui/Button";
import Loader from "../components/ui/Loader";
import ErrorMessage from "../components/ui/ErrorMessage";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../api/client";
import { deletePhoto } from "../api/photos";
import { fetchProfile } from "../api/users";
import type { Photo, PublicProfile, Role } from "../api/types";

const LIMIT = 9;

const roleLabels: Record<Role, string> = {
  user: "Користувач",
  moderator: "Модератор",
  admin: "Адміністратор",
};

function formatDate(iso: string) {
  const d = new Date(iso);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${String(d.getFullYear()).slice(2)}`;
}

const iconProps = {
  width: 16,
  height: 16,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export default function ProfilePage() {
  const { username: param = "" } = useParams();
  const { user, loading: authLoading, logout } = useAuth();
  const navigate = useNavigate();
  const username = param === "me" && user ? user.username : param;

  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [actionError, setActionError] = useState("");

  const isOwn = !!user && user.username === username;
  const canManage = isOwn || user?.role === "admin";

  // Новий користувач: починаємо з першої сторінки
  useEffect(() => {
    setPage(1);
    setProfile(null);
  }, [username]);

  useEffect(() => {
    if (!username || username === "me") return;
    let ignore = false;
    setLoading(true);
    setError("");
    setNotFound(false);

    fetchProfile(username, page, LIMIT)
      .then((result) => {
        if (!ignore) setProfile(result);
      })
      .catch((err) => {
        if (ignore) return;
        if (err instanceof ApiError && err.status === 404) setNotFound(true);
        else setError(err instanceof ApiError ? err.message : "Не вдалося завантажити профіль.");
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [username, page, reloadKey]);

  async function handleDelete(photo: Photo) {
    if (!window.confirm("Видалити цю світлину?")) return;
    setActionError("");
    try {
      await deletePhoto(photo.id);
      if (profile && profile.photos.length === 1 && page > 1) setPage(page - 1);
      else setReloadKey((k) => k + 1);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Не вдалося видалити світлину.");
    }
  }

  async function handleLogout() {
    await logout();
    navigate("/");
  }

  function changePage(next: number) {
    setPage(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (authLoading) return <Loader />;
  if (param === "me" && !user) return <Navigate to="/auth?mode=login" replace />;

  if (notFound) {
    return (
      <div className="mx-auto max-w-300 px-4 py-16 text-center md:px-8">
        <p className="mb-4 text-lg text-navy">Користувача не знайдено.</p>
        <Link to="/home" className="text-primary-start underline">
          Повернутися до світлин
        </Link>
      </div>
    );
  }

  if (!profile) {
    return error ? (
      <div className="mx-auto max-w-300 px-4 py-10 md:px-8">
        <ErrorMessage message={error} />
      </div>
    ) : (
      <Loader />
    );
  }

  return (
    <div className="mx-auto max-w-300 px-4 pb-12 md:px-8">
      <div className="border-b border-navy/20 py-4">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 font-heading text-lg font-semibold text-primary-start"
        >
          <svg {...iconProps} width={22} height={22}>
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
          Назад
        </button>
      </div>

      <div className="flex items-center justify-between py-6">
        <h1 className="font-heading text-2xl font-bold uppercase text-navy md:text-3xl">
          Профіль користувача
        </h1>
        {isOwn && (
          <span className="flex items-center gap-2 text-sm text-navy">
            <span className="h-2 w-2 rounded-full bg-green-500" />
            Online
          </span>
        )}
      </div>

      <section className="flex flex-col gap-6 border-b border-navy/20 pb-6 md:flex-row md:items-start md:justify-between">
        <div className="flex gap-4">
          <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-md bg-linear-to-r from-primary-start to-primary-end font-heading text-3xl font-semibold text-white">
            {profile.name.charAt(0).toUpperCase()}
          </span>
          <div className="flex flex-col gap-1 text-sm text-navy">
            <p className="font-semibold">{profile.name}</p>
            <p className="text-xs text-primary-start">@{profile.username}</p>
            {isOwn && user && (
              <p className="text-xs text-primary-end">{roleLabels[user.role]}</p>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2 text-sm text-navy md:items-start">
          <p>
            <span className="text-primary-start/80">Дата реєстрації</span>{" "}
            <span className="ml-2">{formatDate(profile.createdAt)}</span>
          </p>
          {isOwn && (
            <>
              <Link
                to="/settings"
                className="flex items-center gap-2 text-primary-end hover:underline"
              >
                <svg {...iconProps}>
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
                </svg>
                Редагувати свій профіль
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-2 text-primary-end hover:underline"
              >
                <svg {...iconProps}>
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
                Вийти за акаунта
              </button>
            </>
          )}
        </div>
      </section>

      <section className="pt-6">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="font-heading text-2xl font-bold text-navy">Фото</h2>
            <p className="text-sm text-primary-start/80">
              {profile.photoCount} завантажених фото
            </p>
          </div>
          {isOwn && (
            <Link
              to="/upload"
              className="flex h-11 items-center gap-2 rounded-lg bg-linear-to-r from-primary-start to-primary-end px-4 text-sm font-medium text-white hover:brightness-110"
            >
              Додати світлину +
            </Link>
          )}
        </div>

        {actionError && (
          <div className="mb-4">
            <ErrorMessage message={actionError} />
          </div>
        )}
        {error && (
          <div className="mb-4">
            <ErrorMessage message={error} />
          </div>
        )}
        {loading && <Loader />}
        {!loading && profile.photos.length === 0 && (
          <p className="py-12 text-center text-navy/70">Поки що немає завантажених світлин.</p>
        )}

        {!loading && profile.photos.length > 0 && (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {profile.photos.map((photo) => (
                <PhotoCard
                  key={photo.id}
                  photo={photo}
                  footer={
                    canManage ? (
                      <div className="flex gap-3">
                        <Button
                          className="flex-1"
                          onClick={() => navigate(`/upload?photo=${photo.id}`)}
                        >
                          Редагувати
                        </Button>
                        <Button
                          variant="danger"
                          className="flex-1"
                          onClick={() => handleDelete(photo)}
                        >
                          Видалити
                        </Button>
                      </div>
                    ) : undefined
                  }
                />
              ))}
            </div>
            <Pagination
              page={page}
              totalPages={Math.max(1, profile.meta.totalPages)}
              onChange={changePage}
            />
          </>
        )}
      </section>
    </div>
  );
}
