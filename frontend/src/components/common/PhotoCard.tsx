import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import Tag from "./Tag";
import StarRating from "./StarRating";

export interface Photo {
  id: number;
  imageUrl: string;
  author: string;
  avatarUrl: string;
  title: string;
  tags: string[];
  rating: number;
  ratingCount: number;
  createdAt: string; // ISO-рядок
  location?: string;
}

function formatDate(iso: string) {
  return new Date(iso)
    .toLocaleString("uk-UA", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
    .replace(",", "");
}

interface PhotoCardProps {
  photo: Photo;
  footer?: ReactNode; // замінює кнопку «Детальніше»
}

export default function PhotoCard({ photo, footer }: PhotoCardProps) {
  return (
    <article className="flex flex-col gap-3">
      <div className="relative">
        <img
          src={photo.imageUrl}
          alt={photo.title}
          className="aspect-square w-full rounded-lg object-cover"
        />
        <Link
          to={`/photo/${photo.id}`}
          aria-label="Відкрити світлину"
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-md border border-white/80 text-white transition hover:bg-black/30"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 3 21 3 21 9" />
            <polyline points="9 21 3 21 3 15" />
            <line x1="21" y1="3" x2="14" y2="10" />
            <line x1="3" y1="21" x2="10" y2="14" />
          </svg>
        </Link>
      </div>

      <div className="flex items-center gap-3">
        <img
          src={photo.avatarUrl}
          alt={photo.author}
          className="h-10 w-10 rounded-full object-cover"
        />
        <span className="font-heading text-lg font-semibold text-navy">{photo.author}</span>
        {photo.location && <span className="ml-auto text-sm text-navy">{photo.location}</span>}
      </div>

      <h3 className="font-heading text-base font-semibold text-primary-start">{photo.title}</h3>

      <div className="flex flex-wrap gap-x-2 gap-y-1 text-navy/60">
        {photo.tags.map((tag) => (
          <Tag key={tag}>{tag}</Tag>
        ))}
      </div>

      <StarRating value={photo.rating} count={photo.ratingCount} />

      <div className="flex justify-between text-xs text-navy/70">
        <span>Опубліковано</span>
        <span>{formatDate(photo.createdAt)}</span>
      </div>

      {footer ?? (
        <Link
          to={`/photo/${photo.id}`}
          className="flex h-11 items-center justify-center rounded-lg bg-linear-to-r from-primary-start to-primary-end text-sm font-medium text-white hover:brightness-110"
        >
          Детальніше
        </Link>
      )}
    </article>
  );
}