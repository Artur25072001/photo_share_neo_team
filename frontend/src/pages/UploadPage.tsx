import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Input from "../components/ui/Input";
import Button from "../components/ui/Button";
import Loader from "../components/ui/Loader";
import ErrorMessage from "../components/ui/ErrorMessage";
import TagInput, { MAX_TAGS } from "../components/photo/TagInput";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../api/client";
import {
  createPhoto,
  fetchPhoto,
  updatePhoto,
  type PhotoFilter,
  type PhotoInput,
} from "../api/photos";

const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];
const MAX_MB = 10;

const FILTERS: { value: PhotoFilter; label: string; css: string }[] = [
  { value: "normal", label: "Normal", css: "none" },
  { value: "fade", label: "Fade", css: "contrast(0.85) saturate(0.8) brightness(1.05)" },
  {
    value: "fade-warm",
    label: "Fade warm",
    css: "contrast(0.85) saturate(0.85) sepia(0.35) brightness(1.05)",
  },
  {
    value: "fade-cool",
    label: "Fade cool",
    css: "contrast(0.85) saturate(0.85) hue-rotate(15deg) brightness(1.05)",
  },
];

type Errors = Partial<Record<"file" | "title" | "description" | "tags" | "location", string>>;

function Slider({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="flex flex-col gap-2 text-sm text-primary-end">
      <span className="flex justify-between">
        {label}
        <span className="text-navy/70">{value}</span>
      </span>
      <input
        type="range"
        min={-100}
        max={100}
        step={1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="accent-primary-end"
      />
      <span className="flex justify-between text-xs text-navy/60">
        <span>-100</span>
        <span>0</span>
        <span>100</span>
      </span>
    </label>
  );
}

export default function UploadPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const editId = Number(params.get("photo")) || null;
  const isEdit = editId !== null;
  const fileInput = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | undefined>(undefined);
  const [existingImage, setExistingImage] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [location, setLocation] = useState("");
  const [resize, setResize] = useState(0);
  const [scale, setScale] = useState(0);
  const [filter, setFilter] = useState<PhotoFilter>("normal");

  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState("");

  const previewSrc = previewUrl ?? existingImage;
  const filterCss = FILTERS.find((f) => f.value === filter)?.css ?? "none";

  // Звільняємо тимчасове посилання на файл
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  // Режим редагування: завантажуємо поточну світлину
  useEffect(() => {
    if (editId === null) return;
    let ignore = false;
    setPageLoading(true);
    setLoadError("");

    fetchPhoto(editId)
      .then((photo) => {
        if (ignore) return;
        setTitle(photo.title);
        setDescription(photo.description);
        setTags(photo.tags);
        setLocation(photo.location ?? "");
        setExistingImage(photo.imageUrl);
      })
      .catch((err) => {
        if (!ignore) {
          setLoadError(err instanceof ApiError ? err.message : "Не вдалося завантажити світлину.");
        }
      })
      .finally(() => {
        if (!ignore) setPageLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [editId]);

  function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0];
    if (!picked) return;

    if (!ACCEPTED.includes(picked.type)) {
      setErrors((prev) => ({ ...prev, file: "Підтримуються лише JPG, PNG та WebP" }));
      return;
    }
    if (picked.size > MAX_MB * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, file: `Файл завеликий (максимум ${MAX_MB} МБ)` }));
      return;
    }
    setErrors((prev) => ({ ...prev, file: undefined }));
    setFile(picked);
    setPreviewUrl(URL.createObjectURL(picked));
  }

  function validate(): Errors {
    const found: Errors = {};
    if (!isEdit && !file) found.file = "Оберіть зображення";
    if (title.trim().length < 2) found.title = "Введіть заголовок (мінімум 2 символи)";
    if (title.length > 100) found.title = "Максимум 100 символів";
    if (!description.trim()) found.description = "Додайте опис світлини";
    if (description.length > 500) found.description = "Максимум 500 символів";
    if (tags.length > MAX_TAGS) found.tags = `Максимум ${MAX_TAGS} тегів`;
    if (location.length > 100) found.location = "Максимум 100 символів";
    return found;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setServerError("");

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const input: PhotoInput = {
      title: title.trim(),
      description: description.trim(),
      tags,
      location: location.trim(),
      transformation: { resize, scale, filter },
      file,
    };

    setLoading(true);
    try {
      const result =
        editId !== null ? await updatePhoto(editId, input) : await createPhoto(user, input);
      navigate(`/photo/${result.id}`);
    } catch (err) {
      setServerError(
        err instanceof ApiError ? err.message : "Не вдалося зберегти світлину. Спробуйте ще раз."
      );
    } finally {
      setLoading(false);
    }
  }

  if (pageLoading) return <Loader />;

  if (loadError) {
    return (
      <div className="mx-auto max-w-300 px-4 py-10 md:px-8">
        <ErrorMessage message={loadError} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-300 px-4 pb-12 md:px-8">
      <div className="border-b border-navy/20 py-4">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 font-heading text-lg font-semibold text-primary-start"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
          Назад
        </button>
      </div>

      <h1 className="py-6 font-heading text-2xl font-bold uppercase text-navy md:text-3xl">
        {isEdit ? "Редагування фото" : "Завантаження та редагування фото"}
      </h1>

      <form onSubmit={handleSubmit} noValidate className="grid gap-8 lg:grid-cols-2 lg:gap-10">
        <div>
          <div className="relative aspect-[7/6] overflow-hidden rounded-lg bg-primary-start/10">
            {previewSrc ? (
              <div className="flex h-full w-full items-center justify-center">
                <img
                  src={previewSrc}
                  alt="Попередній перегляд"
                  className="object-cover"
                  style={{
                    width: `${100 + resize * 0.4}%`,
                    height: `${100 + resize * 0.4}%`,
                    transform: `scale(${1 + scale / 200})`,
                    filter: filterCss,
                  }}
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                className="flex h-full w-full flex-col items-center justify-center gap-2 border-2 border-dashed border-primary-start/50 text-primary-end hover:bg-primary-start/10"
              >
                <span className="text-lg font-semibold">Оберіть зображення</span>
                <span className="text-xs text-navy/60">JPG, PNG або WebP, до {MAX_MB} МБ</span>
              </button>
            )}
          </div>

          {!isEdit && previewSrc && (
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className="mt-3 text-sm text-primary-end underline"
            >
              Обрати інший файл
            </button>
          )}
          {errors.file && <p className="mt-2 text-xs text-danger">{errors.file}</p>}
          <input
            ref={fileInput}
            type="file"
            accept={ACCEPTED.join(",")}
            className="hidden"
            onChange={handleFile}
          />
        </div>

        <div className="flex flex-col gap-4">
          <Input
            id="title"
            label="Заголовок зображення"
            placeholder="Введіть заголовок"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            error={errors.title}
          />

          <div className="flex flex-col gap-1">
            <label htmlFor="description" className="text-base leading-[22px] text-navy">
              Опис фото
            </label>
            <textarea
              id="description"
              rows={3}
              placeholder="Опис фото..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={`w-full resize-none rounded-lg border bg-transparent px-3 py-3 text-base text-navy outline-none placeholder:text-primary-start/80 focus:border-pressed ${
                errors.description ? "border-danger" : "border-primary-end"
              }`}
            />
            <div className="flex justify-between text-xs">
              <span className="text-danger">{errors.description}</span>
              <span className="text-navy/60">{description.length}/500</span>
            </div>
          </div>

          <TagInput value={tags} onChange={setTags} error={errors.tags} />

          <Input
            id="location"
            label="Локація"
            placeholder="Додати локацію"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            error={errors.location}
          />

          <div className="grid gap-6 rounded-lg border border-primary-start/40 bg-[#e9efff] p-4 sm:grid-cols-2">
            <Slider label="Змінити розмір" value={resize} onChange={setResize} />
            <Slider label="Масштабувати" value={scale} onChange={setScale} />
          </div>

          <div className="rounded-lg border border-primary-start/40 bg-[#e9efff] p-4">
            <p className="mb-3 font-heading text-lg text-primary-end">Фільтри</p>
            <div className="grid grid-cols-4 gap-3">
              {FILTERS.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => setFilter(f.value)}
                  aria-pressed={filter === f.value}
                  className={`flex flex-col items-center gap-1 rounded-lg p-1 text-xs text-primary-end ${
                    filter === f.value ? "bg-primary-start/20 ring-2 ring-primary-end" : ""
                  }`}
                >
                  {previewSrc ? (
                    <img
                      src={previewSrc}
                      alt=""
                      className="aspect-square w-full rounded-md object-cover"
                      style={{ filter: f.css }}
                    />
                  ) : (
                    <span className="aspect-square w-full rounded-md bg-primary-start/20" />
                  )}
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {serverError && <ErrorMessage message={serverError} />}

          <Button type="submit" disabled={loading}>
            {loading ? "Зачекайте..." : isEdit ? "Зберегти зміни" : "Опублікувати"}
          </Button>
        </div>
      </form>
    </div>
  );
}