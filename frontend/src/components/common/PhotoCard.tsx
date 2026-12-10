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
  createdAt: string;
}

export default function PhotoCard({ photo }: { photo: Photo }) {
  return (
    <article className="flex flex-col gap-2">
      <img
        src={photo.imageUrl}
        alt={photo.title}
        className="aspect-square w-full rounded-lg object-cover"
      />
      <div className="flex items-center gap-3">
        <img
          src={photo.avatarUrl}
          alt={photo.author}
          className="h-10 w-10 rounded-full object-cover"
        />
        <span className="font-semibold text-navy">{photo.author}</span>
      </div>
      <h3 className="font-semibold text-primary-end">{photo.title}</h3>
      <div className="flex flex-wrap gap-x-2 gap-y-1">
        {photo.tags.map((tag) => (
          <Tag key={tag}>{tag}</Tag>
        ))}
      </div>
      <StarRating value={photo.rating} count={photo.ratingCount} />
      <div className="flex justify-between text-xs text-navy/70">
        <span>Опубліковано</span>
        <span>{photo.createdAt}</span>
      </div>
      <Link
        to={`/photo/${photo.id}`}
        className="flex h-11 items-center justify-center rounded-lg bg-linear-to-r from-primary-start to-primary-end text-sm font-medium text-white hover:brightness-110"
      >
        Детальніше
      </Link>
    </article>
  );
}