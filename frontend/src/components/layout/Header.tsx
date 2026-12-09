import { Link, NavLink } from "react-router-dom";
import Button from "../ui/Button";

const isAuth = false;

const navClass = ({ isActive }: { isActive: boolean }) =>
  `pb-1 text-sm text-white/80 transition hover:text-white ${
    isActive ? "border-b border-white text-white" : ""
  }`;

export default function Header() {
  return (
    <header className="bg-navy">
      <div className="mx-auto flex h-14 max-w-300 items-center justify-between gap-4 px-4 md:px-8">
        <div className="flex items-center gap-6 md:gap-12">
          <Link to="/" className="font-logo text-xl text-white">
            PhotoShare
          </Link>
          <nav className="hidden items-center gap-6 sm:flex">
            <NavLink to="/home" className={navClass}>Світлини</NavLink>
            <NavLink to="/profile/me" className={navClass}>Мій профіль</NavLink>
            <NavLink to="/about" className={navClass}>Про нас</NavLink>
          </nav>
        </div>

        {isAuth ? (
          <Link to="/upload" className="text-sm text-white">Додати світлину +</Link>
        ) : (
          <div className="flex gap-2">
            <Link to="/auth">
              <Button className="h-9 w-auto text-xs">Увійти</Button>
            </Link>
            <Link to="/auth">
              <Button variant="outline" className="h-9 w-auto border-white/60 text-xs text-white hover:bg-white/10">
                Зареєструватися
              </Button>
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}