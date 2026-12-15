import { useState, type ChangeEvent, type FormEvent } from "react";
import Input from "../components/ui/Input";
import Button from "../components/ui/Button";
import ErrorMessage from "../components/ui/ErrorMessage";
import Avatar from "../components/common/Avatar";
import { useAuth, type User } from "../context/AuthContext";
import { ApiError } from "../api/client";
import { updateMyProfile } from "../api/users";
import { USERNAME_MSG, USERNAME_RE, normalizeField } from "../utils/validation";

type Values = { name: string; username: string };
type Errors = Partial<Record<keyof Values, string>>;

const roleLabels: Record<User["role"], string> = {
  user: "Користувач",
  moderator: "Модератор",
  admin: "Адміністратор",
};

function validate(v: Values): Errors {
  const errors: Errors = {};
  const name = v.name.trim();
  if (name.length < 2 || name.length > 100) errors.name = "Ім'я: від 2 до 100 символів";
  if (!USERNAME_RE.test(v.username)) errors.username = USERNAME_MSG;
  return errors;
}

function formatDate(iso: string) {
  const d = new Date(iso);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${String(d.getFullYear()).slice(2)}`;
}

export default function SettingsPage() {
  const { user, updateUser } = useAuth();

  const [values, setValues] = useState<Values>({
    name: user?.name ?? "",
    username: user?.username ?? "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState("");
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);

  if (!user) return null;

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    setValues({ ...values, [name]: normalizeField(name, value) });
    setSaved(false);
  }

  function handleReset() {
    if (!user) return;
    setValues({ name: user.name, username: user.username });
    setErrors({});
    setServerError("");
    setSaved(false);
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
      });
      updateUser(updated);
      setValues({ name: updated.name, username: updated.username });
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
        <Avatar
          name={user.name}
          className="h-24 w-24 border-4 border-page text-4xl md:h-32 md:w-32"
        />
        <div className="pb-2 text-right text-xs text-primary-start/80">
          <p>{roleLabels[user.role]}</p>
          <p>
            дата реєстрації <span className="ml-2 text-navy/70">{formatDate(user.createdAt)}</span>
          </p>
        </div>
      </div>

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
          <div>
            <Input
              id="email"
              name="email"
              type="email"
              label="Електронна пошта"
              value={user.email}
              disabled
              readOnly
            />
            <p className="mt-1 text-xs text-navy/60">Пошта використовується для входу й не змінюється</p>
          </div>
        </div>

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
