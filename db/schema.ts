import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const entries = sqliteTable("entries", {
  id: text("id").primaryKey(),
  entryDate: text("entry_date").notNull(),
  title: text("title").notNull().default(""),
  content: text("content").notNull().default(""),
  mood: text("mood").notNull().default("🌿"),
  tags: text("tags").notNull().default("[]"),
  createdAt: integer("created_at").notNull(),
});

export const photos = sqliteTable("photos", {
  id: text("id").primaryKey(),
  entryId: text("entry_id").notNull(),
  objectKey: text("object_key").notNull(),
  fileName: text("file_name").notNull(),
  contentType: text("content_type").notNull(),
  createdAt: integer("created_at").notNull(),
});
