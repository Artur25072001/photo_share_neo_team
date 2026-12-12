import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import logoLight from "../../assets/logo-light.png";

const iconProps = {
  width: 18,
  height: 18,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

const socialClass =
  "flex h-9 w-9 items-center justify-center rounded-full border border-white/60 text-white transition hover:bg-white/10";

export default function Footer() {
  const { user } = useAuth();
  const profilePath = user ? `/profile/${user.username}` : "/auth?mode=login";

  return (
    <footer className="bg-navy text-white">
      <div className="mx-auto grid max-w-300 gap-10 px-4 py-10 md:grid-cols-[1fr_1.5fr_1fr] md:px-8">
        <Link to="/" className="self-center">
          <img src={logoLight} alt="PhotoShare" className="h-10 w-auto" />
        </Link>

        <nav className="grid grid-cols-2 gap-x-8 gap-y-3 text-sm">
          <Link to="/home" className="hover:underline">
            Світлини
          </Link>
          <Link to={profilePath} className="hover:underline">
            Мій профіль
          </Link>
          <Link to="/about" className="hover:underline">
            Про нас
          </Link>
          <span />
          <Link to="/upload" className="hover:underline">
            Додати Світлину
          </Link>
        </nav>

        <div className="flex flex-col gap-4 text-sm">
          <div>
            <p className="font-medium">Гаряча лінія</p>
            <p>0 800 502 200</p>
            <p>+38 044 290 16 83</p>
          </div>

          <div className="flex gap-3">
            <a href="#" aria-label="Facebook" className={socialClass}>
              <svg {...iconProps}>
                <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
              </svg>
            </a>
            <a href="#" aria-label="Instagram" className={socialClass}>
              <svg {...iconProps}>
                <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
              </svg>
            </a>
            <a href="#" aria-label="Twitter" className={socialClass}>
              <svg {...iconProps}>
                <path d="M23 3a10.9 10.9 0 0 1-3.14 1.53 4.48 4.48 0 0 0-7.86 3v1A10.66 10.66 0 0 1 3 4s-4 9 5 13a11.64 11.64 0 0 1-7 2c9 5 20 0 20-11.5a4.5 4.5 0 0 0-.08-.83A7.72 7.72 0 0 0 23 3z" />
              </svg>
            </a>
            <a href="#" aria-label="LinkedIn" className={socialClass}>
              <svg {...iconProps}>
                <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                <rect x="2" y="9" width="4" height="12" />
                <circle cx="4" cy="4" r="2" />
              </svg>
            </a>
          </div>
        </div>
      </div>

      <p className="mx-auto max-w-250 border-t border-white/20 py-4 text-center text-xs">
        © 2025 PhotoShare. All rights reserved.
      </p>
    </footer>
  );
}