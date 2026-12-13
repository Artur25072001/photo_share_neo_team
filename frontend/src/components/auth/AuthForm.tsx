import { useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import Input from "../ui/Input";
import Button from "../ui/Button";
import { useAuth } from "../../context/AuthContext";
import { ApiError } from "../../api/client";
import ErrorMessage from "../ui/ErrorMessage";

type Mode = "login" | "register";
type Values = { name: string; username: string; email: string; password: string };
type Errors = Partial<Record<keyof Values, string>>;

// За яким полем бекенд приймає вхід. Звір з docs/API.md: "email" або "username"
const LOGIN_BY = "email" as "email" | "username";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_RE = /^[a-zA-Z0-9_.]{3,30}$/;

function validate(mode: Mode, v: Values): Errors {
  const errors: Errors = {};

  if (mode === "register") {
    if (v.name.trim().length < 2) errors.name = "Введіть ім'я (мінімум 2 символи)";
    if (!USERNAME_RE.test(v.username)) {
      errors.username = "3-30 символів: літери, цифри, _ або .";
    }
    if (!EMAIL_RE.test(v.email)) errors.email = "Введіть коректну пошту";
    if (v.password.length < 8) errors.password = "Пароль має містити мінімум 8 символів";
    return errors;
  }

  if (LOGIN_BY === "email") {
    if (!EMAIL_RE.test(v.email)) errors.email = "Введіть коректну пошту";
  } else if (!USERNAME_RE.test(v.username)) {
    errors.username = "3-30 символів: літери, цифри, _ або .";
  }
  if (v.password.length === 0) errors.password = "Введіть пароль";

  return errors;
}

export default function AuthForm({ mode }: { mode: Mode }) {
  const isRegister = mode === "register";
  const showUsername = isRegister || LOGIN_BY === "username";
  const showEmail = isRegister || LOGIN_BY === "email";
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [values, setValues] = useState<Values>({
    name: "",
    username: "",
    email: "",
    password: "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    setValues({ ...values, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setServerError("");

    const found = validate(mode, values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setLoading(true);
    try {
      if (isRegister) {
        await register({
          name: values.name,
          username: values.username,
          email: values.email,
          password: values.password,
        });
        navigate("/auth?mode=login");
        return;
      }
      await login({ [LOGIN_BY]: values[LOGIN_BY], password: values.password });
      navigate("/home");
    } catch (err) {
      setServerError(
        err instanceof ApiError
          ? err.message
          : "Не вдалося виконати запит. Спробуйте ще раз."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <h1
        className={`text-center font-poppins text-4xl font-semibold uppercase text-[#254a8f] lg:text-[48px] lg:leading-[1.34] ${
          isRegister ? "mb-5 lg:mb-14" : "mb-5 lg:mb-6"
        }`}
      >
        {isRegister ? "Реєстрація" : "Вхід"}
      </h1>

      <form
        onSubmit={handleSubmit}
        noValidate
        className={`mx-auto flex w-full max-w-md flex-col rounded-lg bg-[#e9efff] px-6 py-6 shadow-lg lg:max-w-none ${
          isRegister ? "" : "lg:py-1.5"
        }`}
      >
        <div className={`flex flex-col gap-4 ${isRegister ? "" : "lg:gap-6"}`}>
          {isRegister && (
            <Input
              id="name"
              name="name"
              label="Ім'я"
              placeholder="Введіть Ім'я"
              value={values.name}
              onChange={handleChange}
              error={errors.name}
            />
          )}

          {showUsername && (
            <Input
              id="username"
              name="username"
              label="UserName"
              placeholder="Введіть UserName"
              value={values.username}
              onChange={handleChange}
              error={errors.username}
            />
          )}

          {showEmail && (
            <Input
              id="email"
              name="email"
              type="email"
              label="Електронна пошта"
              placeholder="Введіть Пошту"
              value={values.email}
              onChange={handleChange}
              error={errors.email}
            />
          )}

          <Input
            id="password"
            name="password"
            type="password"
            label="Пароль"
            placeholder="Введіть Пароль"
            value={values.password}
            onChange={handleChange}
            error={errors.password}
          />
        </div>

        {!isRegister && (
          <button
            type="button"
            className="mt-2 self-start font-sans text-sm leading-[18px] text-primary-start underline lg:mt-[25px]"
          >
            Забули пароль?
          </button>
        )}

        {serverError && (
          <div className="mt-3">
            <ErrorMessage message={serverError} />
          </div>
        )}
        <div className={`mt-4 ${isRegister ? "lg:mt-5" : "lg:mt-[33px]"}`}>
          <Button type="submit" disabled={loading}>
            {loading ? "Зачекайте..." : isRegister ? "Зареєструватись" : "Увійти"}
          </Button>
        </div>

        {isRegister && (
          <p className="mx-auto mt-2.5 max-w-79.5 text-center font-sans text-xs font-medium leading-5 text-navy/60">
            Натискаючи кнопку реєстрації, ви погоджуєтесь з умовами використання сервісу.
          </p>
        )}

        <p
          className={`text-center font-sans text-sm leading-[18px] text-navy ${
            isRegister ? "mt-4 lg:mt-[19px]" : "mt-5 lg:mt-[38px]"
          }`}
        >
          {isRegister ? "Вже є обліковий запис? " : "Немає облікового запису? "}
          <Link
            to={isRegister ? "/auth?mode=login" : "/auth?mode=register"}
            className="text-primary-start underline"
          >
            {isRegister ? "Увійти" : "Зареєструватися"}
          </Link>
        </p>
      </form>
    </div>
  );
}