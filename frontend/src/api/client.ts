const BASE_URL = import.meta.env.VITE_API_URL ?? "/api";

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// Частину повідомлень бекенд повертає англійською: показуємо українською
const KNOWN_MESSAGES: Record<string, string> = {
  "Invalid credentials": "Невірна пошта або пароль",
  "Account is banned": "Акаунт заблоковано",
  "Username or email is already taken": "Користувач з таким username або email уже існує",
  "Username is already taken": "Такий username уже зайнятий",
  "Authentication required": "Потрібно увійти в акаунт",
  "Invalid or expired token": "Сесія завершилась. Увійдіть знову",
  "Photo not found": "Світлину не знайдено",
  "User not found": "Користувача не знайдено",
  "Comment not found": "Коментар не знайдено",
  "Only the owner or an admin can modify this photo":
    "Змінювати світлину може лише власник або адміністратор",
  "Only the author can edit this comment": "Редагувати коментар може лише його автор",
  "Forbidden resource": "Недостатньо прав для цієї дії",
  "Insufficient role": "Недостатньо прав для цієї дії",
  "Cannot rate own photo": "Не можна оцінювати власну світлину",
  "You have already rated this photo": "Ви вже оцінили цю світлину",
  "Rating not found": "Оцінку не знайдено",
  "Author not found": "Автора не знайдено",
  "Author filter is available only to moderator and admin":
    "Фільтр за автором доступний лише модератору й адміністратору",
  "Admin cannot change own status": "Адміністратор не може змінити власний статус",
};

const STATUS_MESSAGES: Record<number, string> = {
  401: "Потрібно увійти в акаунт",
  403: "Недостатньо прав для цієї дії",
  404: "Не знайдено",
  413: "Файл завеликий",
};

function translate(message: string) {
  return KNOWN_MESSAGES[message] ?? message;
}

async function readError(response: Response): Promise<string> {
  try {
    const data = await response.json();
    if (typeof data.message === "string") return translate(data.message);
    if (Array.isArray(data.message)) return data.message.map(translate).join(". ");
  } catch {
    // відповідь без JSON
  }
  return STATUS_MESSAGES[response.status] ?? "Щось пішло не так. Спробуйте ще раз.";
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const isForm = options.body instanceof FormData;
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      credentials: "include", // токен у httpOnly cookie
      headers: isForm || options.body === undefined ? undefined : { "Content-Type": "application/json" },
      ...options,
    });
  } catch {
    throw new ApiError(0, "Сервер недоступний. Спробуйте пізніше.");
  }

  if (!response.ok) {
    throw new ApiError(response.status, await readError(response));
  }

  // DELETE та інші маршрути без тіла повертають порожню відповідь
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "POST", body: body === undefined ? undefined : JSON.stringify(body) }),
  postForm: <T>(path: string, form: FormData) => request<T>(path, { method: "POST", body: form }),
  put: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "PUT", body: body === undefined ? undefined : JSON.stringify(body) }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "PATCH", body: body === undefined ? undefined : JSON.stringify(body) }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
};
