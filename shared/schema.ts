import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  telegramId: text("telegram_id").notNull().unique(),
  username: text("username").notNull(),
  coinBalance: integer("coin_balance").notNull().default(0),
  hasCompletedFirstPurchase: boolean("has_completed_first_purchase").notNull().default(false),
  referralCode: text("referral_code").notNull().unique(),
  referredBy: text("referred_by"),
  joinedAt: timestamp("joined_at").notNull().defaultNow(),
  isAdmin: boolean("is_admin").notNull().default(false),
});

export const tasks = pgTable("tasks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  type: text("type").notNull(), // 'follow' | 'like'
  target: text("target").notNull(), // username or video URL
  reward: integer("reward").notNull(),
  completionsRequired: integer("completions_required").notNull().default(10),
  currentCompletions: integer("current_completions").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  createdBy: text("created_by"), // admin user ID or 'system'
});

export const taskCompletions = pgTable("task_completions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  taskId: text("task_id").notNull().references(() => tasks.id),
  userId: text("user_id").notNull().references(() => users.id),
  completedAt: timestamp("completed_at").notNull().defaultNow(),
});

export const purchases = pgTable("purchases", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: text("user_id").notNull().references(() => users.id),
  type: text("type").notNull(), // 'followers' | 'likes'
  quantity: integer("quantity").notNull(),
  cost: integer("cost").notNull(),
  target: text("target").notNull(), // username or video URL
  status: text("status").notNull().default("processing"), // 'processing' | 'completed'
  currentProgress: integer("current_progress").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const referrals = pgTable("referrals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  referrerId: text("referrer_id").notNull().references(() => users.id),
  referredId: text("referred_id").notNull().references(() => users.id),
  bonusEarned: integer("bonus_earned").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const adminSettings = pgTable("admin_settings", {
  id: varchar("id").primaryKey().default("default"),
  signupBonus: integer("signup_bonus").notNull().default(500),
  referralBonus: integer("referral_bonus").notNull().default(100),
  followReward: integer("follow_reward").notNull().default(50),
  likeReward: integer("like_reward").notNull().default(30),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const activities = pgTable("activities", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: text("user_id").notNull().references(() => users.id),
  type: text("type").notNull(), // 'earn' | 'spend' | 'referral' | 'signup'
  description: text("description").notNull(),
  coinChange: integer("coin_change").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const coinPackages = pgTable("coin_packages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(), // e.g., "Starter Pack"
  coins: integer("coins").notNull(), // amount of coins
  price: integer("price").notNull(), // price in naira
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  createdBy: text("created_by"), // admin user ID
});

export const coinPurchases = pgTable("coin_purchases", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: text("user_id").notNull().references(() => users.id),
  packageId: text("package_id").notNull().references(() => coinPackages.id),
  coins: integer("coins").notNull(), // coins to be credited
  price: integer("price").notNull(), // amount paid in naira
  senderName: text("sender_name").notNull(), // name of person who sent payment
  status: text("status").notNull().default("pending"), // pending, confirmed, rejected
  createdAt: timestamp("created_at").notNull().defaultNow(),
  confirmedAt: timestamp("confirmed_at"),
  confirmedBy: text("confirmed_by"), // admin user ID who confirmed
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  joinedAt: true,
});

export const insertTaskSchema = createInsertSchema(tasks).omit({
  id: true,
  createdAt: true,
  currentCompletions: true,
  isActive: true,
});

export const insertPurchaseSchema = createInsertSchema(purchases).omit({
  id: true,
  createdAt: true,
  status: true,
  currentProgress: true,
});

export const insertAdminSettingsSchema = createInsertSchema(adminSettings).omit({
  id: true,
  updatedAt: true,
});

export const insertCoinPackageSchema = createInsertSchema(coinPackages).omit({
  id: true,
  createdAt: true,
  isActive: true,
});

export const insertCoinPurchaseSchema = createInsertSchema(coinPurchases).omit({
  id: true,
  createdAt: true,
  status: true,
  confirmedAt: true,
  confirmedBy: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Task = typeof tasks.$inferSelect;
export type InsertTask = z.infer<typeof insertTaskSchema>;
export type Purchase = typeof purchases.$inferSelect;
export type InsertPurchase = z.infer<typeof insertPurchaseSchema>;
export type Referral = typeof referrals.$inferSelect;
export type AdminSettings = typeof adminSettings.$inferSelect;
export type InsertAdminSettings = z.infer<typeof insertAdminSettingsSchema>;
export type Activity = typeof activities.$inferSelect;
export type TaskCompletion = typeof taskCompletions.$inferSelect;
export type CoinPackage = typeof coinPackages.$inferSelect;
export type InsertCoinPackage = z.infer<typeof insertCoinPackageSchema>;
export type CoinPurchase = typeof coinPurchases.$inferSelect;
export type InsertCoinPurchase = z.infer<typeof insertCoinPurchaseSchema>;
