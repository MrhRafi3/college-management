import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

const isGenerateOnly = process.argv.includes('generate');

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url:
      process.env.DATABASE_URL ??
      (isGenerateOnly
        ? 'postgresql://postgres:postgres@localhost:5432/saic_campus_dev'
        : env('DATABASE_URL')),
  },
});
