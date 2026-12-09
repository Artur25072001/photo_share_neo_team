import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="bg-navy text-white">
      <div className="mx-auto grid max-w-300 gap-8 px-4 py-10 md:grid-cols-3 md:px-8">
        <span className="font-logo text-2xl">PhotoShare</span>

        <nav className="flex flex-col gap-3 text-sm text-white/90">
          <Link to="/home">Світлини</Link>
          <Link to="/about">Про нас</Link>
          <Link to="/upload">Додати світлину</Link>
          <Link to="/profile/me">Мій профіль</Link>
        </nav>

        <div className="text-sm">
          <p className="font-medium">Гаряча лінія</p>
          <p>0 800 502 200</p>
          <p>+38 044 290 16 83</p>
        </div>
      </div>
      <p className="border-t border-white/20 py-4 text-center text-xs">
        © 2025 PhotoShare. All rights reserved.
      </p>
    </footer>
  );
}