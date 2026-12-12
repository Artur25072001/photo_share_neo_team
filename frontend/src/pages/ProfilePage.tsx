import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import PhotoCard, { type Photo } from "../components/common/PhotoCard";
import Pagination from "../components/common/Pagination";
import Button from "../components/ui/Button";
import Loader from "../components/ui/Loader";
import ErrorMessage from "../components/ui/ErrorMessage";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../api/client";
import { deletePhoto, fetchProfile, fetchUserPhotos, type Profile } from "../api/users";

const LIMIT = 9;

const roleLabels: Record<Profile["role"], string> = {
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
  width: 18,
  height: 18,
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

  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState("");
  const [notFound, setNotFound] = useState(false);

  const [page, setPage] = useState(1);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [total, setTotal] = useState(0);
  const [photosLoading, setPhotosLoading] = useState(true);
  const [photosError, setPhotosError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [actionError, setActionError] = useState("");

  const isOwn = !!user && user.username === username;
  const canManage = isOwn || user?.role === "admin";

  useEffect(() => {
    if (!username || username === "me") return;
    let ignore = false;
    setProfileLoading(true);
    setProfileError("");
    setNotFound(false);
    setPage(1);

    fetchProfile(username)
      .then((p) => {
        if (!ignore) setProfile(p);
      })
      .catch((err) => {
        if (ignore) return;
        if (err instanceof ApiError && err.status === 404) setNotFound(true);
        else
          setProfileError(
            err instanceof ApiError ? err.message : "Не вдалося завантажити профіль."
          );
      })
      .finally(() => {
        if (!ignore) setProfileLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [username]);

  useEffect(() => {
    if (!username || username === "me") return;
    let ignore = false;
    setPhotosLoading(true);
    setPhotosError("");

    fetchUserPhotos(username, page, LIMIT)
      .then((result) => {
        if (ignore) return;
        setPhotos(result.items);
        setTotal(result.total);
      })
      .catch((err) => {
        if (ignore) return;
        setPhotosError(
          err instanceof ApiError ? err.message : "Не вдалося завантажити світлини."
        );
      })
      .finally(() => {
        if (!ignore) setPhotosLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [username, page, reloadKey]);

  async function handleDelete(photo: Photo) {
    if (!window.confirm(`Видалити світлину «${photo.title}»?`)) return;
    setActionError("");
    try {
      await deletePhoto(photo.id);
      if (photos.length === 1 && page > 1) setPage(page - 1);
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
  if (profileLoading) return <Loader />;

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

  if (profileError || !profile) {
    return (
      <div className="mx-auto max-w-300 px-4 py-10 md:px-8">
        <ErrorMessage message={profileError || "Не вдалося завантажити профіль."} />
      </div>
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
          {profile.avatarUrl ? (
            <img
              src={profile.avatarUrl}
              alt={profile.name}
              className="h-20 w-20 rounded-md object-cover"
            />
          ) : (
            <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-md bg-linear-to-r from-primary-start to-primary-end font-heading text-3xl font-semibold text-white">
              {profile.name.charAt(0).toUpperCase()}
            </span>
          )}
          <div className="flex flex-col gap-1 text-sm text-navy">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <p className="font-semibold">{profile.name}</p>
                <p className="text-xs text-primary-start">{profile.username}</p>
              </div>
              <span className="flex items-center gap-1 text-xs text-primary-end">
                <svg {...iconProps} width={16} height={16}>
                  <circle cx="12" cy="12" r="3" />
                  <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" />
                </svg>
                {roleLabels[profile.role]}
              </span>
            </div>
            <p className="max-w-md text-primary-start/80">{profile.bio}</p>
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
                <svg {...iconProps} width={16} height={16}>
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
                <svg {...iconProps} width={16} height={16}>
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
            <p className="text-sm text-primary-start/80">{total} завантажених фото</p>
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
        {photosLoading && <Loader />}
        {!photosLoading && photosError && <ErrorMessage message={photosError} />}
        {!photosLoading && !photosError && photos.length === 0 && (
          <p className="py-12 text-center text-navy/70">Поки що немає завантажених світлин.</p>
        )}

        {!photosLoading && !photosError && photos.length > 0 && (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {photos.map((photo) => (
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
              totalPages={Math.max(1, Math.ceil(total / LIMIT))}
              onChange={changePage}
            />
          </>
        )}
      </section>
    </div>
  );
}