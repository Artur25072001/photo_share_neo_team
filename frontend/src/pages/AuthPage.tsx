import { Link, useSearchParams } from "react-router-dom";
import AuthForm from "../components/auth/AuthForm";
import cloudsImg from "../assets/auth-clouds.jpg";

export default function AuthPage() {
  const [params] = useSearchParams();
  const mode = params.get("mode") === "login" ? "login" : "register";

  return (
    <div className="min-h-screen bg-page">
      <div className="mx-auto max-w-300 px-4 py-6 md:px-8">
        <Link to="/" className="font-logo text-3xl text-neutral-800 md:text-4xl">
          PhotoShare
        </Link>

        <div className="mt-8 grid items-center gap-8 lg:mt-12 lg:grid-cols-2 lg:gap-16">
          <img
            src={cloudsImg}
            alt="Небо з хмарами на заході сонця"
            className="h-56 w-full rounded-2xl object-cover md:h-80 lg:h-135"
          />
          <AuthForm key={mode} mode={mode} />
        </div>
      </div>
    </div>
  );
}