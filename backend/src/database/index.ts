import type { DataSourceOptions } from 'typeorm';
import { User } from '../users/user.entity.js';
import { Photo } from '../photos/photo.entity.js';
import { Tag } from '../photos/tag.entity.js';
import { Comment } from '../comments/comment.entity.js';
import { Rating } from '../ratings/rating.entity.js';
import { TransformedLink } from '../links/transformed-link.entity.js';
import { RevokedToken } from '../auth/revoked-token.entity.js';
import { CreateUsersTable1796817779881 } from './migrations/1796817779881-CreateUsersTable.js';
import { CreatePhotosAndTags1796818040496 } from './migrations/1796818040496-CreatePhotosAndTags.js';
import { CreateCommentsTable1796991595537 } from './migrations/1796991595537-CreateCommentsTable.js';
import { CreateRatingsTable1797400000000 } from './migrations/1797400000000-CreateRatingsTable.js';
import { CreateTransformedLinksTable1797400000001 } from './migrations/1797400000001-CreateTransformedLinksTable.js';
import { CreateRevokedTokensTable1797400000002 } from './migrations/1797400000002-CreateRevokedTokensTable.js';

export const entities: NonNullable<DataSourceOptions['entities']> = [
  User,
  Photo,
  Tag,
  Comment,
  Rating,
  TransformedLink,
  RevokedToken,
];

export const migrations: NonNullable<DataSourceOptions['migrations']> = [
  CreateUsersTable1796817779881,
  CreatePhotosAndTags1796818040496,
  CreateCommentsTable1796991595537,
  CreateRatingsTable1797400000000,
  CreateTransformedLinksTable1797400000001,
  CreateRevokedTokensTable1797400000002,
];
