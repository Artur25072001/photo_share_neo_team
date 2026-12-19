import 'dotenv/config';
import { DataSource } from 'typeorm';
import { entities, migrations } from './index.js';

export default new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities,
  migrations,
  synchronize: false,
});
