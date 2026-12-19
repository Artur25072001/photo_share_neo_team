// Типи відповідей бекенду (див. backend/README.md, розділ API)

export type Role = "user" | "moderator" | "admin";

export interface User {
  id: string;
  name: string;
  username: string;
  email: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
}

export interface PhotoTag {
  id: string;
  name: string;
}

export interface PersonRef {
  id: string;
  username: string;
  name: string;
}

export interface Photo {
  id: string;
  imageUrl: string;
  publicId: string;
  description: string | null;
  urls: { thumb: string; card: string; full: string };
  tags: PhotoTag[];
  author: PersonRef;
  rating: number;
  ratingCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PhotosPage {
  items: Photo[];
  meta: PageMeta;
}

export interface PublicProfile {
  username: string;
  name: string;
  createdAt: string;
  photoCount: number;
  photos: Photo[];
  meta: PageMeta;
}

export interface Comment {
  id: string;
  text: string;
  photoId: string;
  author: PersonRef;
  createdAt: string;
  updatedAt: string;
}

export interface Rating {
  id: string;
  value: number;
  author: PersonRef;
  createdAt: string;
}

export type TransformationName = "thumb" | "card" | "full";

export interface TransformedLink {
  id: string;
  transformation: string;
  url: string;
  qrCode: string; // data URL із зображенням QR-коду
  createdAt: string;
}

export type PhotoSort = "date" | "rating";
export type SortOrder = "asc" | "desc";
