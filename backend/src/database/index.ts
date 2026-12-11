import type { DataSourceOptions } from 'typeorm';
import { User } from '../users/user.entity.js';
import { Photo } from '../photos/photo.entity.js';
import { Tag } from '../photos/tag.entity.js';
import { CreateUsersTable1796817779881 } from './migrations/1796817779881-CreateUsersTable.js';
import { CreatePhotosAndTags1796818040496 } from './migrations/1796818040496-CreatePhotosAndTags.js';

export const entities: NonNullable<DataSourceOptions['entities']> = [
  User,
  Photo,
  Tag,
];

export const migrations: NonNullable<DataSourceOptions['migrations']> = [
  CreateUsersTable1796817779881,
  CreatePhotosAndTags1796818040496,
];
