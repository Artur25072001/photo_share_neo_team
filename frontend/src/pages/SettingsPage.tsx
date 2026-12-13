import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Input from "../components/ui/Input";
import Button from "../components/ui/Button";
import ErrorMessage from "../components/ui/ErrorMessage";
import { useAuth, type User } from "../context/AuthContext";
import { ApiError } from "../api/client";
import { updateMyProfile } from "../api/users";
import {
  EMAIL_MSG,
  EMAIL_RE,
  PASSWORD_MSG,
  PASSWORD_RE,
  USERNAME_MSG,
  USERNAME_RE,
  normalizeField,
} from "../utils/validation";

type Values = {
  name: string;
  username: string;
  email: string;
  phone: string;
  birthday: string;
  bio: string;
  password: string;
};
type Errors = Partial<Record<keyof Values | "avatar", string>>;

function toValues(user: User): Values {
  return {
    name: user.name ?? "",
    username: user.username ?? "",
    email: user.email ?? "",
    phone: user.phone ?? "",
    birthday: user.birthday ?? "",
    bio: user.bio ?? "",
    password: "",
  };
}

function validate(v: Values): Errors {
  const errors: Errors = {};

  if (v.name.trim().length < 2) errors.name = "Введіть ім'я (мінімум 2 символи)";
  if (!USERNAME_RE.test(v.username)) errors.username = USERNAME_MSG;
  if (!EMAIL_RE.test(v.email)) errors.email = EMAIL_MSG;
  if (v.phone && !/^\+?[0-9\s()-]{7,20}$/.test(v.phone)) {
    errors.phone = "Введіть коректний номер телефону";
  }
  if (v.birthday && new Date(v.birthday) > new Date()) {
    errors.birthday = "Дата не може бути в майбутньому";
  }
  if (v.password && !PASSWORD_RE.test(v.password)) errors.password = PASSWORD_MSG;
  if (v.bio.length > 500) errors.bio = "Максимум 500 символів";

  return errors;
}

function formatDate(iso?: string) {
  if (!iso) return "";
  const d = new Date(iso);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${String(d.getFullYear()).slice(2)}`;
}

export default function SettingsPage() {
  const { user, updateUser } = useAuth();
  const fileInput = useRef<HTMLInputElement>(null);

  const [values, setValues] = useState<Values>(() => (user ? toValues(user) : ({} as Values)));
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState("");
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | undefined>(undefined);

  if (!user) return null;

  const avatarSrc = avatarPreview ?? user.avatarUrl;

  function handleChange(e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const { name, value } = e.target;
    setValues({ ...values, [name]: normalizeField(name, value) });
    setSaved(false);
  }

  function handleAvatar(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setErrors({ ...errors, avatar: "Оберіть файл-зображення" });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors({ ...errors, avatar: "Файл завеликий (максимум 5 МБ)" });
      return;
    }
    setErrors({ ...errors, avatar: undefined });
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
    setSaved(false);
  }

  function handleReset() {
    if (!user) return;
    setValues(toValues(user));
    setErrors({});
    setServerError("");
    setSaved(false);
    setAvatarFile(null);
    setAvatarPreview(undefined);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setServerError("");
    setSaved(false);

    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setLoading(true);
    try {
      const updated = await updateMyProfile(user, {
        name: values.name.trim(),
        username: values.username,
        email: values.email,
        phone: values.phone,
        birthday: values.birthday,
        bio: values.bio,
        password: values.password || undefined,
        avatarFile,
      });
      updateUser(updated);
      setValues(toValues(updated));
      setAvatarFile(null);
      setAvatarPreview(undefined);
      setSaved(true);
    } catch (err) {
      setServerError(
        err instanceof ApiError ? err.message : "Не вдалося зберегти зміни. Спробуйте ще раз."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-300 px-4 py-8 md:px-8">
      <div className="h-36 rounded-lg bg-linear-to-r from-primary-start to-primary-end md:h-52" />

      <div className="-mt-12 flex items-end justify-between gap-4 px-2 md:-mt-16 md:px-0">
        <div className="relative">
          {avatarSrc ? (
            <img
              src={avatarSrc}
              alt={user.name}
              className="h-24 w-24 rounded-full border-4 border-page object-cover md:h-32 md:w-32"
            />
          ) : (
            <span className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-page bg-navy font-heading text-4xl font-semibold text-white md:h-32 md:w-32">
              {user.name.charAt(0).toUpperCase()}
            </span>
          )}
          <button
            type="button"
            aria-label="Змінити фото профілю"
            onClick={() => fileInput.current?.click()}
            className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full border border-primary-end bg-white text-primary-end shadow hover:bg-primary-start/10"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
            </svg>
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleAvatar}
          />
        </div>

        {user.createdAt && (
          <p className="pb-2 text-xs text-primary-start/80">
            дата реєстрації <span className="ml-2 text-navy/70">{formatDate(user.createdAt)}</span>
          </p>
        )}
      </div>
      {errors.avatar && <p className="mt-2 text-xs text-danger">{errors.avatar}</p>}

      <form onSubmit={handleSubmit} noValidate className="mx-auto mt-8 max-w-4xl">
        <h2 className="mb-4 font-heading text-lg font-semibold text-primary-end">Особисті дані</h2>

        <div className="grid gap-x-8 gap-y-5 md:grid-cols-3">
          <Input
            id="name"
            name="name"
            label="Ім'я"
            placeholder="Введіть Ім'я"
            value={values.name}
            onChange={handleChange}
            error={errors.name}
          />
          <Input
            id="username"
            name="username"
            label="UserName"
            placeholder="Введіть UserName"
            value={values.username}
            onChange={handleChange}
            error={errors.username}
          />
          <Input
            id="password"
            name="password"
            type="password"
            label="Пароль"
            placeholder="Новий пароль (необов'язково)"
            value={values.password}
            onChange={handleChange}
            error={errors.password}
          />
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
          <Input
            id="phone"
            name="phone"
            type="tel"
            label="Телефон"
            placeholder="Введіть Номер Телефону"
            value={values.phone}
            onChange={handleChange}
            error={errors.phone}
          />
          <Input
            id="birthday"
            name="birthday"
            type="date"
            label="День Народження"
            value={values.birthday}
            onChange={handleChange}
            error={errors.birthday}
          />
        </div>

        <h2 className="mb-2 mt-8 font-heading text-lg font-semibold text-primary-end">
          Додаткові дані
        </h2>
        <textarea
          id="bio"
          name="bio"
          rows={3}
          placeholder="Введіть додаткові дані"
          value={values.bio}
          onChange={handleChange}
          className={`w-full resize-none rounded-lg border bg-transparent px-3 py-3 text-base text-navy outline-none placeholder:text-primary-start/80 focus:border-pressed ${
            errors.bio ? "border-danger" : "border-primary-start/60"
          }`}
        />
        {errors.bio && <span className="text-xs text-danger">{errors.bio}</span>}

        <div className="mt-4 space-y-3">
          {serverError && <ErrorMessage message={serverError} />}
          {saved && (
            <p role="status" className="text-sm text-green-700">
              Зміни збережено.
            </p>
          )}
        </div>

        <div className="mt-6 flex flex-col justify-center gap-4 sm:flex-row">
          <Button
            type="button"
            variant="outline"
            className="sm:w-64"
            onClick={handleReset}
            disabled={loading}
          >
            Скинути
          </Button>
          <Button type="submit" className="sm:w-64" disabled={loading}>
            {loading ? "Зачекайте..." : "Застосувати Зміни"}
          </Button>
        </div>
      </form>
    </div>
  );
}