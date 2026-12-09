import { Link, NavLink } from "react-router-dom";


const isAuth = false;
const username = "Іванка";

const navClass = ({ isActive }: { isActive: boolean }) =>
  `pb-1 text-sm transition hover:text-white ${
    isActive ? "border-b border-white text-white" : "text-white/80"
  }`;

const primaryBtn =
  "flex h-9 items-center justify-center rounded-lg bg-linear-to-r from-primary-start to-primary-end px-4 text-xs font-medium text-white transition hover:brightness-110 active:bg-pressed active:bg-none sm:text-sm";

const outlineBtn =
  "flex h-9 items-center justify-center rounded-lg border border-white/60 px-4 text-xs font-medium text-white transition hover:bg-white/10 sm:text-sm";

export default function Header() {
  return (
    <header className="bg-navy">
      <div className="mx-auto flex h-14 max-w-300 items-center justify-between gap-4 px-4 md:px-8">
        <div className="flex items-center gap-6 md:gap-12">
          <Link to="/" className="font-logo text-xl text-white">
            PhotoShare
          </Link>

          <nav className="hidden items-center gap-6 sm:flex">
            <NavLink to="/home" className={navClass}>
              Світлини
            </NavLink>
            <NavLink to="/profile/me" className={navClass}>
              Мій профіль
            </NavLink>
            <NavLink to="/about" className={navClass}>
              Про нас
            </NavLink>
          </nav>
        </div>

        {isAuth ? (
          <div className="flex items-center gap-3">
            <Link to="/upload" className={primaryBtn}>
              Додати світлину +
            </Link>
            <Link to="/settings" className="text-sm text-white">
              {username}
            </Link>
          </div>
        ) : (
          <div className="flex gap-2">
            <Link to="/auth?mode=login" className={primaryBtn}>
              Увійти
            </Link>
            <Link to="/auth?mode=register" className={outlineBtn}>
              Зареєструватися
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}