import { api } from "./client";
import type { Photo } from "../components/common/PhotoCard";
import type { User } from "../context/AuthContext";
import { mockPhotos } from "../mocks/photos";
import type { PhotoPageResult } from "./photos";

export interface Profile {
  name: string;
  username: string;
  bio: string;
  avatarUrl?: string;
  role: "user" | "moderator" | "admin";
  createdAt: string;
}

export interface ProfileUpdate {
  name: string;
  username: string;
  email: string;
  phone: string;
  birthday: string;
  bio: string;
  password?: string;
  avatarFile?: File | null;
}

const MOCK = import.meta.env.VITE_MOCK_AUTH === "true";
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Тестові світлини, які «видалили» під час сесії
const deletedIds = new Set<number>();

function displayName(username: string) {
  return username === "ivanka" ? "Іванка" : username.charAt(0).toUpperCase() + username.slice(1);
}

export async function fetchProfile(username: string): Promise<Profile> {
  if (MOCK) {
    await wait(300);
    return {
      name: displayName(username),
      username,
      bio: "Приєднуйся до мене у візуальні подорожі емоцій, історій та натхнення. Давай досліджувати красу світу разом",
      role: "user",
      createdAt: "2025-03-03T10:00:00.000Z",
    };
  }
  return api.get<Profile>(`/users/${encodeURIComponent(username)}`);
}

export async function fetchUserPhotos(
  username: string,
  page: number,
  limit: number
): Promise<PhotoPageResult> {
  if (MOCK) {
    await wait(300);
    const author = displayName(username);
    const list: Photo[] = mockPhotos
      .slice(0, 12)
      .filter((p) => !deletedIds.has(p.id))
      .map((p) => ({ ...p, author }));
    const start = (page - 1) * limit;
    return { items: list.slice(start, start + limit), total: list.length };
  }

  // Назву параметра author і формат відповіді звір із docs/API.md
  const params = new URLSearchParams({
    author: username,
    page: String(page),
    limit: String(limit),
  });
  return api.get<PhotoPageResult>(`/photos?${params.toString()}`);
}

export async function deletePhoto(id: number): Promise<void> {
  if (MOCK) {
    await wait(300);
    deletedIds.add(id);
    return;
  }
  await api.delete(`/photos/${id}`);
}

export async function updateMyProfile(current: User, data: ProfileUpdate): Promise<User> {
  if (MOCK) {
    await wait(500);
    return {
      ...current,
      name: data.name,
      username: data.username,
      email: data.email,
      phone: data.phone,
      birthday: data.birthday,
      bio: data.bio,
      avatarUrl: data.avatarFile ? URL.createObjectURL(data.avatarFile) : current.avatarUrl,
    };
  }

  const payload: Record<string, string> = {
    name: data.name,
    username: data.username,
    email: data.email,
    phone: data.phone,
    birthday: data.birthday,
    bio: data.bio,
  };
  if (data.password) payload.password = data.password;

  // Поля запиту звір із docs/API.md (PUT /api/users/me, issue #21).
  // Завантаження аватара: уточни в бекендера, як воно передається.
  await api.put("/users/me", payload);
  return api.get<User>("/users/me");
}