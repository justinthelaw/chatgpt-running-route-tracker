import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
export const routes = sqliteTable('routes', {
  id: text('id').primaryKey(),
  data: text('data').notNull(),
  createdBy: text('created_by').notNull(),
  updatedBy: text('updated_by').notNull(),
  revision: integer('revision').notNull().default(1),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
  deletedAt: integer('deleted_at'),
});
export const apiCache = sqliteTable('api_cache', {
  key: text('key').primaryKey(), data: text('data').notNull(), expiresAt: integer('expires_at').notNull(),
});
export const apiLimits = sqliteTable('api_limits', {
  key: text('key').primaryKey(), nextAt: integer('next_at').notNull(),
});
export const landmarks = sqliteTable('landmarks', {
  id: text('id').primaryKey(),
  data: text('data').notNull(),
  revision: integer('revision').notNull().default(1),
  updatedBy: text('updated_by').notNull(),
  updatedAt: integer('updated_at').notNull(),
  deletedAt: integer('deleted_at'),
});
