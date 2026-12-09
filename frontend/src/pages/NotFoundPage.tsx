import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center gap-4 px-4 py-16 text-center">
      <h1 className="font-heading text-2xl font-bold text-navy md:text-3xl">
        Ooops! Щось розмилося. Цей момент не збережено
      </h1>
      <p className="font-heading text-8xl font-bold text-navy md:text-9xl">404</p>
      <p className="max-w-md text-primary-end">
        Сторінку не знайдено. Але не засмучуйтесь — повернімося назад і знайдемо щось цікаве.
      </p>
      <Link
        to="/"
        className="flex h-11 items-center justify-center rounded-lg bg-linear-to-r from-primary-start to-primary-end px-8 text-sm font-medium text-white hover:brightness-110"
      >
        Повернутися до світлин
      </Link>
    </div>
  );
}