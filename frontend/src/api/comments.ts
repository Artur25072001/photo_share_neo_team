import { api } from "./client";
import type { User } from "../context/AuthContext";

export interface Comment {
  id: number;
  author: {
    username: string;
    name: string;
    avatarUrl?: string;
    role: "user" | "moderator" | "admin";
    banned?: boolean;
  };
  text: string;
  createdAt: string;
  updatedAt: string;
}

const MOCK = import.meta.env.VITE_MOCK_AUTH === "true";
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const store = new Map<number, Comment[]>();
let nextId = 1000;

function seed(): Comment[] {
  const now = Date.now();
  const before = (hours: number) => new Date(now - hours * 3600_000).toISOString();
  return [
    {
      id: nextId++,
      author: { username: "maryna", name: "Марина К.", role: "user" },
      text: "Ця фотографія просто чарівна! Атмосфера передана неймовірно, а кольори виглядають дуже природно. Хочеться бачити більше таких чудових знімків!",
      createdAt: before(20),
      updatedAt: before(20),
    },
    {
      id: nextId++,
      author: { username: "dmytro", name: "Дмитро І.", role: "moderator" },
      text: "Мені дуже сподобалась ця фотографія! Вона справді передає атмосферу заходу сонця.",
      createdAt: before(30),
      updatedAt: before(26),
    },
    {
      id: nextId++,
      author: { username: "marina_zh", name: "Марина Ж.", role: "user", banned: true },
      text: "",
      createdAt: before(40),
      updatedAt: before(40),
    },
  ];
}

function list(photoId: number): Comment[] {
  let comments = store.get(photoId);
  if (!comments) {
    comments = seed();
    store.set(photoId, comments);
  }
  return comments;
}

export async function fetchComments(photoId: number): Promise<Comment[]> {
  if (MOCK) {
    await wait(300);
    return [...list(photoId)].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }
  // Шлях і формат відповіді звір зі Swagger (issue #19)
  return api.get<Comment[]>(`/photos/${photoId}/comments`);
}

export async function addComment(photoId: number, user: User, text: string): Promise<Comment> {
  if (MOCK) {
    await wait(300);
    const now = new Date().toISOString();
    const comment: Comment = {
      id: nextId++,
      author: {
        username: user.username,
        name: user.name,
        avatarUrl: user.avatarUrl,
        role: user.role,
      },
      text,
      createdAt: now,
      updatedAt: now,
    };
    list(photoId).push(comment);
    return comment;
  }
  return api.post<Comment>(`/photos/${photoId}/comments`, { text });
}

export async function updateComment(photoId: number, id: number, text: string): Promise<Comment> {
  if (MOCK) {
    await wait(300);
    const comment = list(photoId).find((c) => c.id === id);
    if (!comment) throw new Error("not found");
    comment.text = text;
    comment.updatedAt = new Date().toISOString();
    return { ...comment };
  }
  // Шлях звір зі Swagger (issue #20)
  return api.put<Comment>(`/comments/${id}`, { text });
}

export async function deleteComment(photoId: number, id: number): Promise<void> {
  if (MOCK) {
    await wait(300);
    store.set(
      photoId,
      list(photoId).filter((c) => c.id !== id)
    );
    return;
  }
  await api.delete(`/comments/${id}`);
}