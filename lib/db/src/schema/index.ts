import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  numeric,
  varchar,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const sections = pgTable("sections", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const teams = pgTable("teams", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull().unique(),
  sectionId: integer("section_id")
    .references(() => sections.id)
    .notNull(),
  mailboxEmail: varchar("mailbox_email", { length: 255 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const escalationLevels = pgTable("escalation_levels", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull().unique(),
  level: integer("level").notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const emailStatuses = pgTable("email_statuses", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 50 }).notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const priorities = pgTable("priorities", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 50 }).notNull().unique(),
  color: varchar("color", { length: 20 }).notNull(),
  level: integer("level").notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const slaLevels = pgTable("sla_levels", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 50 }).notNull().unique(),
  color: varchar("color", { length: 20 }).notNull(),
  maxResponseHours: numeric("max_response_hours", {
    precision: 6,
    scale: 2,
  }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const emailGroups = pgTable("email_groups", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  teamId: integer("team_id").references(() => teams.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const slaEmailGroups = pgTable("sla_email_groups", {
  id: serial("id").primaryKey(),
  slaLevelId: integer("sla_level_id")
    .references(() => slaLevels.id)
    .notNull(),
  emailGroupId: integer("email_group_id")
    .references(() => emailGroups.id)
    .notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    username: varchar("username", { length: 100 }).notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    passwordHash: text("password_hash").notNull(),
    fullName: varchar("full_name", { length: 200 }),
    role: varchar("role", { length: 50 }).notNull().default("user"),
    isAdmin: boolean("is_admin").notNull().default(false),
    canManageUsers: boolean("can_manage_users").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("users_email_idx").on(table.email),
    uniqueIndex("users_username_idx").on(table.username),
  ]
);

export const userTeamAccess = pgTable(
  "user_team_access",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .references(() => users.id)
      .notNull(),
    teamId: integer("team_id")
      .references(() => teams.id)
      .notNull(),
    sectionId: integer("section_id")
      .references(() => sections.id)
      .notNull(),
    role: varchar("role", { length: 50 }).notNull().default("member"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("user_team_access_unique").on(table.userId, table.teamId),
    index("user_team_access_user_idx").on(table.userId),
    index("user_team_access_team_idx").on(table.teamId),
  ]
);

export const emailRecords = pgTable(
  "email_records",
  {
    id: serial("id").primaryKey(),
    refCode: varchar("ref_code", { length: 50 }).notNull().unique(),
    subject: text("subject").notNull(),
    aiSummary: text("ai_summary"),
    categoryId: integer("category_id").references(() => categories.id),
    type: varchar("type", { length: 50 }),
    priorityId: integer("priority_id").references(() => priorities.id),
    owner: varchar("owner", { length: 200 }),
    teamId: integer("team_id").references(() => teams.id),
    statusId: integer("status_id").references(() => emailStatuses.id),
    slaLevelId: integer("sla_level_id").references(() => slaLevels.id),
    escalationLevelId: integer("escalation_level_id").references(
      () => escalationLevels.id
    ),
    delayHours: numeric("delay_hours", { precision: 10, scale: 2 }).default(
      "0"
    ),
    rootCause: varchar("root_cause", { length: 200 }),
    mailbox: varchar("mailbox", { length: 255 }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    lastActionAt: timestamp("last_action_at").defaultNow().notNull(),
  },
  (table) => [
    index("email_records_team_idx").on(table.teamId),
    index("email_records_status_idx").on(table.statusId),
    index("email_records_priority_idx").on(table.priorityId),
    index("email_records_sla_idx").on(table.slaLevelId),
    index("email_records_category_idx").on(table.categoryId),
    index("email_records_created_idx").on(table.createdAt),
  ]
);

export const emailJourneySteps = pgTable(
  "email_journey_steps",
  {
    id: serial("id").primaryKey(),
    emailRecordId: integer("email_record_id")
      .references(() => emailRecords.id)
      .notNull(),
    stepOrder: integer("step_order").notNull(),
    action: text("action").notNull(),
    performedBy: varchar("performed_by", { length: 200 }),
    notes: text("notes"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("email_journey_email_idx").on(table.emailRecordId),
  ]
);

export const passwordResetTokens = pgTable("password_reset_tokens", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .references(() => users.id)
    .notNull(),
  token: varchar("token", { length: 255 }).notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  usedAt: timestamp("used_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export const insertPasswordResetTokenSchema = createInsertSchema(passwordResetTokens).omit({ id: true, createdAt: true });
export type InsertPasswordResetToken = z.infer<typeof insertPasswordResetTokenSchema>;
