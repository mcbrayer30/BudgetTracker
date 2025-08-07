import { type BudgetPeriod, type Category, type BudgetItem, type InsertBudgetPeriod, type InsertCategory, type InsertBudgetItem, type BudgetItemWithCategory, type CategoryWithItems, type BudgetSummary } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Budget Periods
  getBudgetPeriods(): Promise<BudgetPeriod[]>;
  getBudgetPeriod(id: string): Promise<BudgetPeriod | undefined>;
  createBudgetPeriod(period: InsertBudgetPeriod): Promise<BudgetPeriod>;
  updateBudgetPeriod(id: string, period: Partial<InsertBudgetPeriod>): Promise<BudgetPeriod | undefined>;
  deleteBudgetPeriod(id: string): Promise<boolean>;

  // Categories
  getCategories(): Promise<Category[]>;
  getCategory(id: string): Promise<Category | undefined>;
  createCategory(category: InsertCategory): Promise<Category>;
  updateCategory(id: string, category: Partial<InsertCategory>): Promise<Category | undefined>;
  deleteCategory(id: string): Promise<boolean>;

  // Budget Items
  getBudgetItems(periodId: string): Promise<BudgetItem[]>;
  getBudgetItemsWithCategories(periodId: string): Promise<BudgetItemWithCategory[]>;
  getCategoriesWithItems(periodId: string): Promise<CategoryWithItems[]>;
  getBudgetItem(id: string): Promise<BudgetItem | undefined>;
  createBudgetItem(item: InsertBudgetItem): Promise<BudgetItem>;
  updateBudgetItem(id: string, item: Partial<InsertBudgetItem>): Promise<BudgetItem | undefined>;
  deleteBudgetItem(id: string): Promise<boolean>;

  // Summary calculations
  getBudgetSummary(periodId: string): Promise<BudgetSummary>;
}

export class MemStorage implements IStorage {
  private budgetPeriods: Map<string, BudgetPeriod> = new Map();
  private categories: Map<string, Category> = new Map();
  private budgetItems: Map<string, BudgetItem> = new Map();

  constructor() {
    this.initializeDefaultData();
  }

  private initializeDefaultData() {
    // Create default categories based on the CSV structure
    const defaultCategories = [
      { name: "Income", type: "income", color: "#388E3C", icon: "fas fa-plus", sortOrder: 1 },
      { name: "Giving", type: "expense", color: "#9C27B0", icon: "fas fa-heart", sortOrder: 2 },
      { name: "Saving", type: "expense", color: "#2196F3", icon: "fas fa-piggy-bank", sortOrder: 3 },
      { name: "Housing", type: "expense", color: "#1976D2", icon: "fas fa-home", sortOrder: 4 },
      { name: "Bills & Utilities", type: "expense", color: "#F57C00", icon: "fas fa-bolt", sortOrder: 5 },
      { name: "Transportation", type: "expense", color: "#9C27B0", icon: "fas fa-car", sortOrder: 6 },
      { name: "Food", type: "expense", color: "#FF9800", icon: "fas fa-utensils", sortOrder: 7 },
      { name: "Shopping", type: "expense", color: "#E91E63", icon: "fas fa-shopping-bag", sortOrder: 8 },
      { name: "Personal Care", type: "expense", color: "#FF5722", icon: "fas fa-spa", sortOrder: 9 },
      { name: "Health & Fitness", type: "expense", color: "#4CAF50", icon: "fas fa-heartbeat", sortOrder: 10 },
      { name: "Kids", type: "expense", color: "#FFC107", icon: "fas fa-child", sortOrder: 11 },
      { name: "Travel", type: "expense", color: "#00BCD4", icon: "fas fa-plane", sortOrder: 12 },
      { name: "Entertainment", type: "expense", color: "#673AB7", icon: "fas fa-gamepad", sortOrder: 13 },
      { name: "Education", type: "expense", color: "#795548", icon: "fas fa-book", sortOrder: 14 },
      { name: "Miscellaneous", type: "expense", color: "#607D8B", icon: "fas fa-ellipsis-h", sortOrder: 15 },
    ];

    defaultCategories.forEach(cat => {
      const id = randomUUID();
      this.categories.set(id, { ...cat, id });
    });

    // Create a default budget period for February 2024
    const defaultPeriod = {
      name: "February 2024",
      year: 2024,
      month: 2,
      paycheckDates: ["2/3", "2/10", "2/17", "2/24"],
    };

    const periodId = randomUUID();
    this.budgetPeriods.set(periodId, {
      ...defaultPeriod,
      id: periodId,
      createdAt: new Date(),
    });

    // Add some sample budget items to demonstrate functionality
    const incomeCategory = Array.from(this.categories.values()).find(cat => cat.name === "Income");
    const housingCategory = Array.from(this.categories.values()).find(cat => cat.name === "Housing");
    const foodCategory = Array.from(this.categories.values()).find(cat => cat.name === "Food");
    const transportationCategory = Array.from(this.categories.values()).find(cat => cat.name === "Transportation");

    if (incomeCategory) {
      const salaryId = randomUUID();
      this.budgetItems.set(salaryId, {
        id: salaryId,
        periodId,
        categoryId: incomeCategory.id,
        name: "David's Salary",
        amounts: ["1200.00", "1200.00", "1200.00", "1200.00"],
      });
      
      const brandiIncomeId = randomUUID();
      this.budgetItems.set(brandiIncomeId, {
        id: brandiIncomeId,
        periodId,
        categoryId: incomeCategory.id,
        name: "Brandi's Income",
        amounts: ["800.00", "0.00", "800.00", "0.00"],
      });
    }

    if (housingCategory) {
      const rentId = randomUUID();
      this.budgetItems.set(rentId, {
        id: rentId,
        periodId,
        categoryId: housingCategory.id,
        name: "Rent",
        amounts: ["600.00", "0.00", "0.00", "0.00"],
      });
    }

    if (foodCategory) {
      const groceriesId = randomUUID();
      this.budgetItems.set(groceriesId, {
        id: groceriesId,
        periodId,
        categoryId: foodCategory.id,
        name: "Groceries",
        amounts: ["150.00", "150.00", "150.00", "150.00"],
      });
    }

    if (transportationCategory) {
      const gasId = randomUUID();
      this.budgetItems.set(gasId, {
        id: gasId,
        periodId,
        categoryId: transportationCategory.id,
        name: "Gas",
        amounts: ["80.00", "80.00", "80.00", "80.00"],
      });
    }
  }

  // Budget Periods
  async getBudgetPeriods(): Promise<BudgetPeriod[]> {
    return Array.from(this.budgetPeriods.values()).sort((a, b) => 
      new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime()
    );
  }

  async getBudgetPeriod(id: string): Promise<BudgetPeriod | undefined> {
    return this.budgetPeriods.get(id);
  }

  async createBudgetPeriod(period: InsertBudgetPeriod): Promise<BudgetPeriod> {
    const id = randomUUID();
    const newPeriod: BudgetPeriod = {
      ...period,
      id,
      createdAt: new Date(),
    };
    this.budgetPeriods.set(id, newPeriod);
    return newPeriod;
  }

  async updateBudgetPeriod(id: string, period: Partial<InsertBudgetPeriod>): Promise<BudgetPeriod | undefined> {
    const existing = this.budgetPeriods.get(id);
    if (!existing) return undefined;
    
    const updated = { ...existing, ...period };
    this.budgetPeriods.set(id, updated);
    return updated;
  }

  async deleteBudgetPeriod(id: string): Promise<boolean> {
    return this.budgetPeriods.delete(id);
  }

  // Categories
  async getCategories(): Promise<Category[]> {
    return Array.from(this.categories.values()).sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async getCategory(id: string): Promise<Category | undefined> {
    return this.categories.get(id);
  }

  async createCategory(category: InsertCategory): Promise<Category> {
    const id = randomUUID();
    const newCategory: Category = { ...category, id };
    this.categories.set(id, newCategory);
    return newCategory;
  }

  async updateCategory(id: string, category: Partial<InsertCategory>): Promise<Category | undefined> {
    const existing = this.categories.get(id);
    if (!existing) return undefined;
    
    const updated = { ...existing, ...category };
    this.categories.set(id, updated);
    return updated;
  }

  async deleteCategory(id: string): Promise<boolean> {
    return this.categories.delete(id);
  }

  // Budget Items
  async getBudgetItems(periodId: string): Promise<BudgetItem[]> {
    return Array.from(this.budgetItems.values()).filter(item => item.periodId === periodId);
  }

  async getBudgetItemsWithCategories(periodId: string): Promise<BudgetItemWithCategory[]> {
    const items = await this.getBudgetItems(periodId);
    return items.map(item => {
      const category = this.categories.get(item.categoryId);
      return { ...item, category: category! };
    });
  }

  async getCategoriesWithItems(periodId: string): Promise<CategoryWithItems[]> {
    const categories = await this.getCategories();
    const items = await this.getBudgetItems(periodId);
    
    return categories.map(category => ({
      ...category,
      items: items.filter(item => item.categoryId === category.id),
    }));
  }

  async getBudgetItem(id: string): Promise<BudgetItem | undefined> {
    return this.budgetItems.get(id);
  }

  async createBudgetItem(item: InsertBudgetItem): Promise<BudgetItem> {
    const id = randomUUID();
    const newItem: BudgetItem = { ...item, id };
    this.budgetItems.set(id, newItem);
    return newItem;
  }

  async updateBudgetItem(id: string, item: Partial<InsertBudgetItem>): Promise<BudgetItem | undefined> {
    console.log(`Storage: Looking for budget item ${id}`);
    console.log(`Available items:`, Array.from(this.budgetItems.keys()));
    const existing = this.budgetItems.get(id);
    if (!existing) {
      console.log(`Storage: Budget item ${id} not found`);
      return undefined;
    }
    
    const updated = { ...existing, ...item };
    this.budgetItems.set(id, updated);
    console.log(`Storage: Updated budget item ${id}:`, updated);
    return updated;
  }

  async deleteBudgetItem(id: string): Promise<boolean> {
    return this.budgetItems.delete(id);
  }

  // Summary calculations
  async getBudgetSummary(periodId: string): Promise<BudgetSummary> {
    const itemsWithCategories = await this.getBudgetItemsWithCategories(periodId);
    const period = await this.getBudgetPeriod(periodId);
    
    if (!period) {
      return {
        totalIncome: 0,
        totalOutgo: 0,
        remaining: 0,
        paycheckTotals: [],
      };
    }

    const paycheckCount = period.paycheckDates.length;
    const paycheckTotals = new Array(paycheckCount).fill(0);
    let totalIncome = 0;
    let totalOutgo = 0;

    itemsWithCategories.forEach(item => {
      item.amounts.forEach((amountStr, index) => {
        const amount = parseFloat(amountStr) || 0;
        paycheckTotals[index] += amount;
        
        if (item.category.type === "income") {
          totalIncome += amount;
        } else {
          totalOutgo += amount;
        }
      });
    });

    return {
      totalIncome,
      totalOutgo,
      remaining: totalIncome - totalOutgo,
      paycheckTotals,
    };
  }
}

export const storage = new MemStorage();
