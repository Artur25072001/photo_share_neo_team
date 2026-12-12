import { Link, Navigate, useSearchParams } from "react-router-dom";
import AuthForm from "../components/auth/AuthForm";
import { useAuth } from "../context/AuthContext";
import { useFitScale, useMediaQuery } from "../hooks/useFitScale";
import cloudsImg from "../assets/auth-clouds.jpg";
import logoDark from "../assets/logo-dark.png";

// Одна сцена для входа и регистрации: логотип и фото всегда одного размера
const STAGE_W = 1440;
const STAGE_H = 880;

const PHOTO_TOP = 170;

export default function AuthPage() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const mode = params.get("mode") === "login" ? "login" : "register";
  const isLogin = mode === "login";

  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const scale = useFitScale(STAGE_W, STAGE_H);

  // Якщо користувач уже увійшов, на сторінку авторизації його не пускаємо
  if (user) return <Navigate to="/home" replace />;

  // Мобільна та планшетна версія: звичайна колонка
  if (!isDesktop) {
    return (
      <div className="min-h-screen bg-page px-4 py-4 md:px-8">
        <Link to="/" className="inline-block">
          <img src={logoDark} alt="PhotoShare" className="h-9 w-auto md:h-12" />
        </Link>
        <div className="mx-auto mt-4 flex max-w-md flex-col gap-6 md:max-w-xl">
          <img
            src={cloudsImg}
            alt="Небо з хмарами на заході сонця"
            className="h-40 w-full rounded-lg object-cover md:h-56"
          />
          <AuthForm key={mode} mode={mode} />
        </div>
      </div>
    );
  }

  // Змінюється тільки положення заголовка й панелі праворуч
  const panelTop = isLogin ? PHOTO_TOP + 78 : PHOTO_TOP - 18;

  return (
    <div className="h-dvh overflow-hidden bg-page">
      <div className="mx-auto" style={{ width: STAGE_W * scale, height: STAGE_H * scale }}>
        <div
          className="relative origin-top-left"
          style={{ width: STAGE_W, height: STAGE_H, transform: `scale(${scale})` }}
        >
          <Link to="/" className="absolute left-[159px] top-6">
            <img src={logoDark} alt="PhotoShare" className="w-[429px]" />
          </Link>

          <img
            src={cloudsImg}
            alt="Небо з хмарами на заході сонця"
            className="absolute left-[159px] h-[600px] w-[575px] rounded-[10px] object-cover"
            style={{ top: PHOTO_TOP }}
          />

          <div className="absolute left-[818px] w-[466px]" style={{ top: panelTop }}>
            <AuthForm key={mode} mode={mode} />
          </div>
        </div>
      </div>
    </div>
  );
}