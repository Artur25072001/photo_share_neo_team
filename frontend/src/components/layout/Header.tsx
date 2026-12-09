import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const navClass = ({ isActive }: { isActive: boolean }) =>
  `pb-1 text-sm transition hover:text-white ${
    isActive ? "border-b border-white text-white" : "text-white/80"
  }`;

const primaryBtn =
  "flex h-9 items-center justify-center rounded-lg bg-linear-to-r from-primary-start to-primary-end px-4 text-xs font-medium text-white transition hover:brightness-110 active:bg-pressed active:bg-none sm:text-sm";

const outlineBtn =
  "flex h-9 items-center justify-center rounded-lg border border-white/60 px-4 text-xs font-medium text-white transition hover:bg-white/10 sm:text-sm";

export default function Header() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const profilePath = user ? `/profile/${user.username}` : "/auth?mode=login";

  const links = (
    <>
      <NavLink to="/home" className={navClass} onClick={close}>
        Світлини
      </NavLink>
      <NavLink to={profilePath} className={navClass} onClick={close}>
        Мій профіль
      </NavLink>
      <NavLink to="/about" className={navClass} onClick={close}>
        Про нас
      </NavLink>
    </>
  );

  return (
    <header className="bg-navy">
      <div className="mx-auto flex h-14 max-w-300 items-center justify-between gap-4 px-4 md:px-8">
        <div className="flex items-center gap-4 md:gap-12">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-label="Меню"
            className="text-white sm:hidden"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="4" y1="6" x2="20" y2="6" />
              <line x1="4" y1="12" x2="20" y2="12" />
              <line x1="4" y1="18" x2="20" y2="18" />
            </svg>
          </button>

          <Link to="/" className="font-logo text-xl text-white">
            PhotoShare
          </Link>

          <nav className="hidden items-center gap-6 sm:flex">{links}</nav>
        </div>

        {user ? (
          <div className="flex items-center gap-3">
            <Link to="/upload" className={primaryBtn}>
              Додати світлину +
            </Link>
            <Link to="/settings" className="hidden text-sm text-white sm:block">
              {user.name}
            </Link>
          </div>
        ) : (
          <div className="flex gap-2">
            <Link to="/auth?mode=login" className={primaryBtn}>
              Увійти
            </Link>
            <Link to="/auth?mode=register" className={`${outlineBtn} hidden sm:flex`}>
              Зареєструватися
            </Link>
          </div>
        )}
      </div>

      {open && (
        <nav className="flex flex-col gap-4 border-t border-white/20 px-4 py-4 sm:hidden">
          {links}
          {!user && (
            <NavLink to="/auth?mode=register" className={navClass} onClick={close}>
              Зареєструватися
            </NavLink>
          )}
        </nav>
      )}
    </header>
  );
}