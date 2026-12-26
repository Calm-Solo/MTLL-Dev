import {
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const players = pgTable("players", {
  id: uuid("id").primaryKey(),
  displayName: text("display_name").notNull(),
  lastScoreAt: timestamp("last_score_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const scores = pgTable(
  "scores",
  {
    playerId: uuid("player_id")
      .notNull()
      .references(() => players.id, { onDelete: "cascade" }),
    mode: text("mode").notNull(),
    difficulty: text("difficulty").notNull(),
    columns: integer("columns").notNull(),
    bestScore: integer("best_score").notNull(),
    level: integer("level").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    pk: primaryKey({
      columns: [table.playerId, table.mode, table.difficulty, table.columns],
    }),
  })
);
