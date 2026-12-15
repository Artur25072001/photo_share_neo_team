// Правила з backend/README.md (розділ «Рішення»)
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const USERNAME_RE = /^[a-z0-9_]{3,20}$/;
// 8-128 символів, хоча б одна латинська літера й одна цифра
export const PASSWORD_RE = /^(?=.*[A-Za-z])(?=.*\d).{8,128}$/;

export const EMAIL_MSG = "Введіть коректну пошту";
export const USERNAME_MSG = "3-20 символів: малі латинські літери, цифри та _";
export const PASSWORD_MSG = "8-128 символів, мінімум одна латинська літера й одна цифра";

// username і email завжди зберігаються в нижньому регістрі, без пробілів
export function normalizeField(name: string, value: string) {
  return name === "username" || name === "email" ? value.toLowerCase().trim() : value;
}
