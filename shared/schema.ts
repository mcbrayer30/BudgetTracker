import { pgTable, text, varchar, decimal, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const budgetPeriods = pgTable("budget_periods", {
  id: varchar("id").primaryKey(),
  name: text("name").notNull(),
  year: integer("year").notNull(),
  month: integer("month").notNull(),
  paycheckDates: text("paycheck_dates").array().notNull(), // Array of date strings like "2/3", "2/10"
  createdAt: timestamp("created_at").defaultNow(),
});

export const categories = pgTable("categories", {
  id: varchar("id").primaryKey(),
  name: text("name").notNull(),
  type: text("type").notNull(), // "income" or "expense"
  color: text("color").notNull(),
  icon: text("icon").notNull(),
  sortOrder: integer("sort_order").notNull(),
});

export const budgetItems = pgTable("budget_items", {
  id: varchar("id").primaryKey(),
  periodId: varchar("period_id").notNull(),
  categoryId: varchar("category_id").notNull(),
  name: text("name").notNull(),
  amounts: text("amounts").array().notNull(), // Array of decimal strings for each paycheck period
});

export const insertBudgetPeriodSchema = createInsertSchema(budgetPeriods).omit({
  id: true,
  createdAt: true,
});

export const insertCategorySchema = createInsertSchema(categories).omit({
  id: true,
});

export const insertBudgetItemSchema = createInsertSchema(budgetItems).omit({
  id: true,
});

export type BudgetPeriod = typeof budgetPeriods.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type BudgetItem = typeof budgetItems.$inferSelect;
export type InsertBudgetPeriod = z.infer<typeof insertBudgetPeriodSchema>;
export type InsertCategory = z.infer<typeof insertCategorySchema>;
export type InsertBudgetItem = z.infer<typeof insertBudgetItemSchema>;

// Helper types
export interface BudgetItemWithCategory extends BudgetItem {
  category: Category;
}

export interface CategoryWithItems extends Category {
  items: BudgetItem[];
}

export interface BudgetSummary {
  totalIncome: number;
  totalOutgo: number;
  remaining: number;
  paycheckTotals: number[];
}
