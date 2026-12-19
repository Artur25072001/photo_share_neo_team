import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import logoLight from "../../assets/logo-light.png";

const navClass = ({ isActive }: { isActive: boolean }) =>
  `border-b px-3 py-1 font-heading text-sm transition hover:text-white lg:text-base ${
    isActive ? "border-white/60 font-bold text-white" : "border-transparent text-white/85"
  }`;

const gradientBtn =
  "bg-linear-to-r from-primary-start to-primary-end text-white transition hover:brightness-110 active:bg-pressed active:bg-none";

export default function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  async function handleLogout() {
    close();
    await logout();
    navigate("/");
  }
  const profilePath = user ? `/profile/${user.username}` : "/auth?mode=login";
  const isStaff = user?.role === "admin" || user?.role === "moderator";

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
      {isStaff && (
        <NavLink to="/admin" className={navClass} onClick={close}>
          Користувачі
        </NavLink>
      )}
    </>
  );

  return (
    <header className="bg-navy">
      <div className="mx-auto flex h-16 max-w-300 items-center justify-between gap-4 px-4 md:h-20 md:px-8">
        <div className="flex items-center gap-4 lg:gap-12">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-label="Меню"
            className="text-white md:hidden"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="4" y1="6" x2="20" y2="6" />
              <line x1="4" y1="12" x2="20" y2="12" />
              <line x1="4" y1="18" x2="20" y2="18" />
            </svg>
          </button>

          <Link to="/">
            <img src={logoLight} alt="PhotoShare" className="h-8 w-auto md:h-10" />
          </Link>

          <nav className="hidden items-center gap-2 md:flex">{links}</nav>
        </div>

        {user ? (
          <div className="flex items-center gap-3 md:gap-4">
            <Link
              to="/upload"
              className={`flex h-10 items-center gap-2 rounded-lg px-3 text-sm sm:px-4 ${gradientBtn}`}
            >
              <span className="hidden sm:inline">Додати світлину</span>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="12" cy="12" r="10" fill="white" stroke="none" />
                <line x1="12" y1="8" x2="12" y2="16" stroke="#0d3a99" />
                <line x1="8" y1="12" x2="16" y2="12" stroke="#0d3a99" />
              </svg>
            </Link>

            {/* Аватар та ім'я ведуть у профіль */}
            <Link
              to={`/profile/${user.username}`}
              aria-label="Мій профіль"
              className="flex items-center gap-2 text-white"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-md border border-white/30 bg-primary-start text-sm font-semibold">
                {user.name.charAt(0).toUpperCase()}
              </span>
              <span className="hidden text-xs sm:inline">{user.name}</span>
              <svg className="hidden sm:block" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </Link>

            {/* Шестерня веде в налаштування */}
            <Link to="/settings" aria-label="Налаштування" className="text-white">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Вийти"
              className="hidden items-center gap-1 text-sm text-white/85 hover:text-white md:flex"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              Вийти
            </button>
          </div>
        ) : (
          <div className="flex overflow-hidden rounded-lg shadow-md">
            <Link to="/auth?mode=login" className={`flex h-10 items-center px-4 text-sm sm:px-6 ${gradientBtn}`}>
              Увійти
            </Link>
            <Link
              to="/auth?mode=register"
              className="hidden h-10 items-center bg-[#8fa4d6] px-4 text-sm text-navy transition hover:brightness-110 sm:flex sm:px-6"
            >
              Зареєструватися
            </Link>
          </div>
        )}
      </div>

      {open && (
        <nav className="flex flex-col items-start gap-3 border-t border-white/20 px-4 py-4 md:hidden">
          {links}
          {user && (
            <>
              <NavLink to="/settings" className={navClass} onClick={close}>
                Налаштування
              </NavLink>
              <button
                type="button"
                onClick={handleLogout}
                className="border-b border-transparent px-3 py-1 text-left font-heading text-sm text-white/85 hover:text-white"
              >
                Вийти
              </button>
            </>
          )}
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
