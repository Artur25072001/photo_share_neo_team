import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Button from "../components/ui/Button";
import Loader from "../components/ui/Loader";
import ErrorMessage from "../components/ui/ErrorMessage";
import TagInput, { MAX_TAGS } from "../components/photo/TagInput";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../api/client";
import { createPhoto, fetchPhoto, updatePhoto } from "../api/photos";

const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_MB = 5; // ліміт бекенду
const MAX_DESCRIPTION = 1000;

type Errors = Partial<Record<"file" | "description" | "tags", string>>;

export default function UploadPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const editId = params.get("photo");
  const isEdit = editId !== null;
  const fileInput = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | undefined>(undefined);
  const [existingImage, setExistingImage] = useState<string | undefined>(undefined);
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState<string[]>([]);

  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState("");

  const previewSrc = previewUrl ?? existingImage;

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
        setDescription(photo.description ?? "");
        setTags(photo.tags.map((t) => t.name));
        setExistingImage(photo.urls.full);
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
      setErrors((prev) => ({ ...prev, file: "Підтримуються лише JPG, PNG, WebP та GIF" }));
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
    if (!description.trim()) found.description = "Додайте опис світлини";
    if (description.length > MAX_DESCRIPTION) {
      found.description = `Максимум ${MAX_DESCRIPTION} символів`;
    }
    if (tags.length > MAX_TAGS) found.tags = `Максимум ${MAX_TAGS} тегів`;
    return found;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setServerError("");

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setLoading(true);
    try {
      const result =
        editId !== null
          ? await updatePhoto(editId, description.trim())
          : await createPhoto(user, { description: description.trim(), tags, file });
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
        {isEdit ? "Редагування фото" : "Завантаження фото"}
      </h1>

      <form onSubmit={handleSubmit} noValidate className="grid gap-8 lg:grid-cols-2 lg:gap-10">
        <div>
          <div className="relative aspect-[7/6] overflow-hidden rounded-lg bg-primary-start/10">
            {previewSrc ? (
              <img
                src={previewSrc}
                alt="Попередній перегляд"
                className="h-full w-full object-cover"
              />
            ) : (
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                className="flex h-full w-full flex-col items-center justify-center gap-2 border-2 border-dashed border-primary-start/50 text-primary-end hover:bg-primary-start/10"
              >
                <span className="text-lg font-semibold">Оберіть зображення</span>
                <span className="text-xs text-navy/60">JPG, PNG, WebP або GIF, до {MAX_MB} МБ</span>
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
          <div className="flex flex-col gap-1">
            <label htmlFor="description" className="text-base leading-[22px] text-navy">
              Опис фото
            </label>
            <textarea
              id="description"
              rows={5}
              placeholder="Опис фото..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={`w-full resize-none rounded-lg border bg-transparent px-3 py-3 text-base text-navy outline-none placeholder:text-primary-start/80 focus:border-pressed ${
                errors.description ? "border-danger" : "border-primary-end"
              }`}
            />
            <div className="flex justify-between text-xs">
              <span className="text-danger">{errors.description}</span>
              <span className="text-navy/60">
                {description.length}/{MAX_DESCRIPTION}
              </span>
            </div>
          </div>

          {isEdit ? (
            <div className="flex flex-col gap-1">
              <span className="text-base leading-[22px] text-navy">Теги</span>
              <div className="flex min-h-12 flex-wrap items-center gap-2 rounded-lg border border-primary-start/40 px-3 py-2">
                {tags.length === 0 && <span className="text-sm text-navy/60">Без тегів</span>}
                {tags.map((tag) => (
                  <span key={tag} className="rounded-full bg-navy/70 px-3 py-1 text-xs text-white">
                    #{tag}
                  </span>
                ))}
              </div>
              <span className="text-xs text-navy/60">
                Теги та зображення після публікації змінити не можна
              </span>
            </div>
          ) : (
            <TagInput value={tags} onChange={setTags} error={errors.tags} />
          )}

          {serverError && <ErrorMessage message={serverError} />}

          <Button type="submit" disabled={loading}>
            {loading ? "Зачекайте..." : isEdit ? "Зберегти зміни" : "Опублікувати"}
          </Button>
        </div>
      </form>
    </div>
  );
}
