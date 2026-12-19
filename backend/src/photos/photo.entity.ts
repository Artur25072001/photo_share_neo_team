import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../users/user.entity.js';
import { Tag } from './tag.entity.js';

@Entity('photos')
export class Photo {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 500 })
  imageUrl: string;

  @Column({ length: 255 })
  publicId: string;

  @Column({ type: 'varchar', length: 1000, nullable: true })
  description: string | null;

  @ManyToOne(() => User, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'ownerId' })
  owner: User;

  @ManyToMany(() => Tag, (tag) => tag.photos)
  @JoinTable({
    name: 'photo_tags',
    joinColumn: { name: 'photoId', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'tagId', referencedColumnName: 'id' },
  })
  tags: Tag[];

  /** Середній рейтинг світлини (0 — ще без оцінок). Оновлюється транзакційно. */
  @Column({ type: 'double precision', default: 0 })
  ratingAvg?: number;

  /** Кількість оцінок світлини. */
  @Column({ type: 'int', default: 0 })
  ratingCount?: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
