import { api, ApiError } from "./client";
import type { Rating, User } from "./types";
import { mockPhotos, mockRatings, recalcRating } from "../mocks/photos";

const MOCK = import.meta.env.VITE_MOCK_AUTH === "true";
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function ratePhoto(photoId: string, user: User, value: number): Promise<Rating> {
  if (MOCK) {
    await wait(250);
    const photo = mockPhotos.find((p) => p.id === photoId);
    if (!photo) throw new ApiError(404, "Світлину не знайдено");
    if (photo.author.id === user.id) throw new ApiError(403, "Не можна оцінювати власну світлину");

    const list = mockRatings.get(photoId) ?? [];
    if (list.some((r) => r.author.id === user.id)) {
      throw new ApiError(409, "Ви вже оцінили цю світлину");
    }
    const rating: Rating = {
      id: `rating-${Date.now()}`,
      value,
      author: { id: user.id, username: user.username, name: user.name },
      createdAt: new Date().toISOString(),
    };
    mockRatings.set(photoId, [...list, rating]);
    recalcRating(photo);
    return rating;
  }
  return api.post<Rating>(`/photos/${encodeURIComponent(photoId)}/rating`, { value });
}

// Список усіх оцінок бачать лише модератор і адміністратор
export async function fetchRatings(photoId: string): Promise<Rating[]> {
  if (MOCK) {
    await wait(250);
    return [...(mockRatings.get(photoId) ?? [])];
  }
  return api.get<Rating[]>(`/photos/${encodeURIComponent(photoId)}/rating-list`);
}

export async function deleteRating(photoId: string, id: string): Promise<void> {
  if (MOCK) {
    await wait(250);
    mockRatings.set(
      photoId,
      (mockRatings.get(photoId) ?? []).filter((r) => r.id !== id)
    );
    const photo = mockPhotos.find((p) => p.id === photoId);
    if (photo) recalcRating(photo);
    return;
  }
  await api.delete(`/ratings/${encodeURIComponent(id)}`);
}
