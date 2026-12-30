import { api, ApiError } from "./client";
import type { PublicProfile, User } from "./types";
import { mockPeople, mockPhotos } from "../mocks/photos";

const MOCK = import.meta.env.VITE_MOCK_AUTH === "true";
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function fetchProfile(
  username: string,
  page: number,
  limit: number
): Promise<PublicProfile> {
  if (MOCK) {
    await wait(300);
    const person = mockPeople.find((p) => p.username === username);
    if (!person) throw new ApiError(404, "Користувача не знайдено");

    const own = mockPhotos.filter((p) => p.author.username === username);
    const start = (page - 1) * limit;
    return {
      username: person.username,
      name: person.name,
      createdAt: "2025-03-03T10:00:00.000Z",
      photoCount: own.length,
      photos: own.slice(start, start + limit),
      meta: { page, limit, total: own.length, totalPages: Math.max(1, Math.ceil(own.length / limit)) },
    };
  }
  return api.get<PublicProfile>(
    `/users/${encodeURIComponent(username)}?page=${page}&limit=${limit}`
  );
}

export interface ProfileUpdate {
  name: string;
  username: string;
}

export async function updateMyProfile(current: User, data: ProfileUpdate): Promise<User> {
  if (MOCK) {
    await wait(300);
    return { ...current, ...data };
  }
  // PUT /users/me приймає лише name та username
  return api.put<User>("/users/me", data);
}

// Бан і розбан користувача: лише адміністратор (PATCH /users/:id/status)
export async function setUserActive(id: string, isActive: boolean): Promise<User> {
  if (MOCK) {
    await wait(250);
    return {
      id,
      name: "",
      username: "",
      email: "",
      role: "user",
      isActive,
      createdAt: new Date().toISOString(),
    };
  }
  return api.patch<User>(`/users/${encodeURIComponent(id)}/status`, { isActive });
}
