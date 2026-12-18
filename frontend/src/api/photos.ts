import { api, ApiError } from "./client";
import type { Photo, PhotosPage, User } from "./types";
import { mockPhotos } from "../mocks/photos";

const MOCK = import.meta.env.VITE_MOCK_AUTH === "true";
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export interface PhotoInput {
  description: string;
  tags: string[];
  file: File | null;
}

export async function fetchPhotos(page: number, limit: number): Promise<PhotosPage> {
  if (MOCK) {
    await wait(300);
    const start = (page - 1) * limit;
    const total = mockPhotos.length;
    return {
      items: mockPhotos.slice(start, start + limit),
      meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    };
  }
  return api.get<PhotosPage>(`/photos?page=${page}&limit=${limit}`);
}

export async function fetchPhoto(id: string): Promise<Photo> {
  if (MOCK) {
    await wait(250);
    const photo = mockPhotos.find((p) => p.id === id);
    if (!photo) throw new ApiError(404, "Світлину не знайдено");
    return photo;
  }
  return api.get<Photo>(`/photos/${encodeURIComponent(id)}`);
}

export async function createPhoto(user: User, input: PhotoInput): Promise<Photo> {
  if (MOCK) {
    await wait(500);
    const url = input.file ? URL.createObjectURL(input.file) : "";
    const now = new Date().toISOString();
    const photo: Photo = {
      id: `photo-${Date.now()}`,
      imageUrl: url,
      publicId: `photo_share/${Date.now()}`,
      description: input.description || null,
      urls: { thumb: url, card: url, full: url },
      tags: input.tags.map((name) => ({ id: `tag-${name}`, name })),
      author: { id: user.id, username: user.username, name: user.name },
      createdAt: now,
      updatedAt: now,
    };
    mockPhotos.unshift(photo);
    return photo;
  }

  // Бекенд приймає лише поля file, description та tags (інші відхиляє з 400)
  const form = new FormData();
  if (input.file) form.append("file", input.file);
  form.append("description", input.description);
  input.tags.forEach((tag) => form.append("tags", tag));
  return api.postForm<Photo>("/photos", form);
}

export async function updatePhoto(id: string, description: string): Promise<Photo> {
  if (MOCK) {
    await wait(300);
    const photo = mockPhotos.find((p) => p.id === id);
    if (!photo) throw new ApiError(404, "Світлину не знайдено");
    photo.description = description || null;
    photo.updatedAt = new Date().toISOString();
    return photo;
  }
  // PUT змінює лише опис
  return api.put<Photo>(`/photos/${encodeURIComponent(id)}`, { description });
}

export async function deletePhoto(id: string): Promise<void> {
  if (MOCK) {
    await wait(300);
    const index = mockPhotos.findIndex((p) => p.id === id);
    if (index >= 0) mockPhotos.splice(index, 1);
    return;
  }
  await api.delete(`/photos/${encodeURIComponent(id)}`);
}
