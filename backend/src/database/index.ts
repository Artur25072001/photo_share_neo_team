import type { DataSourceOptions } from 'typeorm';
import { User } from '../users/user.entity.js';
import { Photo } from '../photos/photo.entity.js';
import { Tag } from '../photos/tag.entity.js';
import { Comment } from '../comments/comment.entity.js';
import { CreateUsersTable1796817779881 } from './migrations/1796817779881-CreateUsersTable.js';
import { CreatePhotosAndTags1796818040496 } from './migrations/1796818040496-CreatePhotosAndTags.js';
import { CreateCommentsTable1796991595537 } from './migrations/1796991595537-CreateCommentsTable.js';

export const entities: NonNullable<DataSourceOptions['entities']> = [
  User,
  Photo,
  Tag,
  Comment,
];

export const migrations: NonNullable<DataSourceOptions['migrations']> = [
  CreateUsersTable1796817779881,
  CreatePhotosAndTags1796818040496,
  CreateCommentsTable1796991595537,
];
