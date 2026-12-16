import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Photo } from '../photos/photo.entity.js';

/**
 * Збережене посилання на трансформоване зображення світлини:
 * URL версії (thumb/card/full) та QR-код до нього.
 */
@Entity('transformed_links')
export class TransformedLink {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** Назва обраної трансформації (thumb, card, full). */
  @Column({ length: 100 })
  transformation: string;

  /** URL трансформованого зображення (Cloudinary). */
  @Column({ length: 1000 })
  url: string;

  /** QR-код, що закодовує URL, у вигляді PNG data URL. */
  @Column({ type: 'text' })
  qrCode: string;

  @ManyToOne(() => Photo, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'photoId' })
  photo: Photo;

  @CreateDateColumn()
  createdAt: Date;
}