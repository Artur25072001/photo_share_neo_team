import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { Photo } from '../photos/photo.entity.js';
import { User } from '../users/user.entity.js';

/**
 * Оцінка світлини: від 1 до 5 зірок.
 * Один користувач оцінює світлину один раз — обмеження UNIQUE (photoId, authorId).
 */
@Entity('ratings')
@Unique('UQ_ratings_photoId_authorId', ['photo', 'author'])
export class Rating {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'smallint' })
  value: number;

  @ManyToOne(() => Photo, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'photoId' })
  photo: Photo;

  @ManyToOne(() => User, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'authorId' })
  author: User;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}