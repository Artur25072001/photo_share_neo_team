import { useState } from "react";
import { Link } from "react-router-dom";
import PhotoCard from "../components/common/PhotoCard";
import Pagination from "../components/common/Pagination";
import { useAuth } from "../context/AuthContext";
import { mockPhotos } from "../mocks/photos";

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

const iconBtn =
  "flex h-10 w-10 items-center justify-center rounded-lg bg-linear-to-r from-primary-start to-primary-end text-white hover:brightness-110";

export default function WelcomePage() {
  const { user } = useAuth();
  const [page, setPage] = useState(1);

  return (
    <div className="mx-auto max-w-300 px-4 py-10 md:px-8">
      <h1 className="mb-8 border-b border-navy/20 pb-4 font-heading text-2xl font-bold uppercase text-navy md:text-3xl">
        Відкривайте, діліться та надихайте кожним знімком
      </h1>

      {!user && (
        <section className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <p className="max-w-2xl text-navy">
            PhotoShare — соціальна платформа для обміну світлинами. Завантажуйте фото з
            описом і тегами, застосовуйте фільтри, діліться посиланням або QR-кодом,
            коментуйте та оцінюйте роботи інших користувачів.
          </p>
          <div className="flex gap-3">
            <Link
              to="/auth?mode=register"
              className="flex h-11 items-center justify-center rounded-lg bg-linear-to-r from-primary-start to-primary-end px-6 text-sm font-medium text-white hover:brightness-110"
            >
              Зареєструватися
            </Link>
            <Link
              to="/auth?mode=login"
              className="flex h-11 items-center justify-center rounded-lg border border-primary-start px-6 text-sm font-medium text-primary-end hover:bg-primary-start/10"
            >
              Увійти
            </Link>
          </div>
        </section>
      )}

      <div className="mb-6 flex items-center justify-between gap-4">
        <div className="relative w-full max-w-xs">
          <svg {...iconProps} className="absolute left-3 top-1/2 -translate-y-1/2 text-primary-end">
            <circle cx="11" cy="11" r="7" />
            <line x1="21" y1="21" x2="16.5" y2="16.5" />
          </svg>
          <input
            type="search"
            placeholder="Пошук"
            className="h-10 w-full rounded-lg border border-primary-end bg-white/60 pl-10 pr-3 text-sm text-navy outline-none placeholder:text-primary-start/70 focus:border-pressed"
          />
        </div>

        <div className="flex gap-3">
          <button type="button" aria-label="Фільтри" className={iconBtn}>
            <svg {...iconProps}>
              <path d="M3 4h18l-7 8v6l-4 2v-8z" />
            </svg>
          </button>
          <button type="button" aria-label="Сортування" className={iconBtn}>
            <svg {...iconProps}>
              <line x1="4" y1="6" x2="20" y2="6" />
              <line x1="4" y1="12" x2="14" y2="12" />
              <line x1="4" y1="18" x2="9" y2="18" />
            </svg>
          </button>
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {mockPhotos.map((photo) => (
          <PhotoCard key={photo.id} photo={photo} />
        ))}
      </div>

      <Pagination page={page} totalPages={3} onChange={setPage} />
    </div>
  );
}