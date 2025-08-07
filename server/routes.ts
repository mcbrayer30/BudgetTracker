import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertBudgetPeriodSchema, insertCategorySchema, insertBudgetItemSchema } from "@shared/schema";
import { z } from "zod";
import multer from "multer";

const upload = multer({ storage: multer.memoryStorage() });

export async function registerRoutes(app: Express): Promise<Server> {
  // Budget Periods
  app.get("/api/budget-periods", async (req, res) => {
    try {
      const periods = await storage.getBudgetPeriods();
      res.json(periods);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch budget periods" });
    }
  });

  app.get("/api/budget-periods/:id", async (req, res) => {
    try {
      const period = await storage.getBudgetPeriod(req.params.id);
      if (!period) {
        return res.status(404).json({ message: "Budget period not found" });
      }
      res.json(period);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch budget period" });
    }
  });

  app.post("/api/budget-periods", async (req, res) => {
    try {
      const data = insertBudgetPeriodSchema.parse(req.body);
      const period = await storage.createBudgetPeriod(data);
      res.status(201).json(period);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create budget period" });
    }
  });

  app.put("/api/budget-periods/:id", async (req, res) => {
    try {
      const data = insertBudgetPeriodSchema.partial().parse(req.body);
      const period = await storage.updateBudgetPeriod(req.params.id, data);
      if (!period) {
        return res.status(404).json({ message: "Budget period not found" });
      }
      res.json(period);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update budget period" });
    }
  });

  app.delete("/api/budget-periods/:id", async (req, res) => {
    try {
      const success = await storage.deleteBudgetPeriod(req.params.id);
      if (!success) {
        return res.status(404).json({ message: "Budget period not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete budget period" });
    }
  });

  // Categories
  app.get("/api/categories", async (req, res) => {
    try {
      const categories = await storage.getCategories();
      res.json(categories);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch categories" });
    }
  });

  app.get("/api/categories-with-items/:periodId", async (req, res) => {
    try {
      const categoriesWithItems = await storage.getCategoriesWithItems(req.params.periodId);
      res.json(categoriesWithItems);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch categories with items" });
    }
  });

  app.post("/api/categories", async (req, res) => {
    try {
      const data = insertCategorySchema.parse(req.body);
      const category = await storage.createCategory(data);
      res.status(201).json(category);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create category" });
    }
  });

  // Budget Items
  app.get("/api/budget-items/:periodId", async (req, res) => {
    try {
      const items = await storage.getBudgetItemsWithCategories(req.params.periodId);
      res.json(items);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch budget items" });
    }
  });

  app.post("/api/budget-items", async (req, res) => {
    try {
      const data = insertBudgetItemSchema.parse(req.body);
      const item = await storage.createBudgetItem(data);
      res.status(201).json(item);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create budget item" });
    }
  });

  app.put("/api/budget-items/:id", async (req, res) => {
    try {
      console.log(`Updating budget item ${req.params.id}:`, req.body);
      const data = insertBudgetItemSchema.partial().parse(req.body);
      const item = await storage.updateBudgetItem(req.params.id, data);
      if (!item) {
        console.log(`Budget item ${req.params.id} not found`);
        return res.status(404).json({ message: "Budget item not found" });
      }
      console.log(`Successfully updated item:`, item);
      res.json(item);
    } catch (error) {
      console.error("Update budget item error:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update budget item" });
    }
  });

  app.delete("/api/budget-items/:id", async (req, res) => {
    try {
      console.log(`Deleting budget item ${req.params.id}`);
      const success = await storage.deleteBudgetItem(req.params.id);
      if (!success) {
        console.log(`Budget item ${req.params.id} not found for deletion`);
        return res.status(404).json({ message: "Budget item not found" });
      }
      console.log(`Successfully deleted item ${req.params.id}`);
      res.status(204).send();
    } catch (error) {
      console.error("Delete budget item error:", error);
      res.status(500).json({ message: "Failed to delete budget item" });
    }
  });

  // Budget Summary
  app.get("/api/budget-summary/:periodId", async (req, res) => {
    try {
      const summary = await storage.getBudgetSummary(req.params.periodId);
      res.json(summary);
    } catch (error) {
      res.status(500).json({ message: "Failed to calculate budget summary" });
    }
  });

  // CSV Import
  app.post("/api/import-csv/:periodId", upload.single("file"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const csvContent = req.file.buffer.toString("utf-8");
      const lines = csvContent.split("\n").map(line => line.split(","));
      
      // Parse CSV structure similar to the provided format
      const categories = await storage.getCategories();
      const categoryMap = new Map(categories.map(cat => [cat.name.toLowerCase(), cat]));

      let currentCategory: any = null;
      let importedCount = 0;

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (line.length < 2) continue;

        const firstCol = line[0]?.trim();
        const secondCol = line[1]?.trim();

        // Check if this is a category header
        const categoryName = firstCol || secondCol;
        if (categoryName) {
          const matchingCategory = Array.from(categoryMap.values()).find(cat => 
            categoryName.toLowerCase().includes(cat.name.toLowerCase()) ||
            cat.name.toLowerCase().includes(categoryName.toLowerCase())
          );
          if (matchingCategory) {
            currentCategory = matchingCategory;
            continue;
          }
        }

        // If we have a current category and this looks like an item row
        if (currentCategory && secondCol && !["CATEGORY", "Amount"].includes(secondCol)) {
          const amounts = line.slice(2, 6).map(val => val?.replace(/[\$,]/g, "") || "0.00");
          
          if (amounts.some(amount => parseFloat(amount) > 0)) {
            await storage.createBudgetItem({
              periodId: req.params.periodId,
              categoryId: currentCategory.id,
              name: secondCol,
              amounts,
            });
            importedCount++;
          }
        }
      }

      res.json({ message: `Successfully imported ${importedCount} budget items` });
    } catch (error) {
      console.error("CSV import error:", error);
      res.status(500).json({ message: "Failed to import CSV data" });
    }
  });

  // CSV Export
  app.get("/api/export-csv/:periodId", async (req, res) => {
    try {
      const period = await storage.getBudgetPeriod(req.params.periodId);
      const categoriesWithItems = await storage.getCategoriesWithItems(req.params.periodId);
      
      if (!period) {
        return res.status(404).json({ message: "Budget period not found" });
      }

      // Create CSV content
      let csvContent = `Enter dates of paychecks here ==>,,${period.paycheckDates.join(",")},TOTAL\n`;
      
      // Add summary rows
      const summary = await storage.getBudgetSummary(req.params.periodId);
      const totalRow = period.paycheckDates.map(() => "0.00").join(",");
      csvContent += `TOTAL INCOME,,${totalRow},${summary.totalIncome.toFixed(2)}\n`;
      csvContent += `TOTAL OUTGO,,${totalRow},${summary.totalOutgo.toFixed(2)}\n`;
      csvContent += `INCOME - OUTGO,,${totalRow},${summary.remaining.toFixed(2)}\n`;
      csvContent += "\n";

      // Add categories and items
      categoriesWithItems.forEach(category => {
        csvContent += `${category.name.toUpperCase()}\n`;
        
        category.items.forEach(item => {
          const amounts = item.amounts.map(amount => `$${parseFloat(amount).toFixed(2)}`).join(",");
          const total = item.amounts.reduce((sum, amount) => sum + parseFloat(amount), 0);
          csvContent += `,${item.name},${amounts},${total.toFixed(2)}\n`;
        });
        
        csvContent += "\n";
      });

      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", `attachment; filename="${period.name.replace(/\s+/g, "_")}_Budget.csv"`);
      res.send(csvContent);
    } catch (error) {
      console.error("CSV export error:", error);
      res.status(500).json({ message: "Failed to export CSV data" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
