import type { Category } from "@shared/schema";

export interface ImportedBudgetItem {
  categoryName: string;
  itemName: string;
  amounts: string[];
}

export interface ImportResult {
  paycheckDates: string[];
  items: ImportedBudgetItem[];
  summary: {
    totalIncome: number;
    totalOutgo: number;
    remaining: number;
  };
}

export function parseCSVContent(csvContent: string): ImportResult {
  const lines = csvContent.split('\n').map(line => 
    line.split(',').map(cell => cell.trim().replace(/^"|"$/g, ''))
  );

  const result: ImportResult = {
    paycheckDates: [],
    items: [],
    summary: {
      totalIncome: 0,
      totalOutgo: 0,
      remaining: 0,
    },
  };

  // Parse paycheck dates from first line
  const firstLine = lines[0];
  const dateStartIndex = firstLine.findIndex(cell => cell.includes('==>'));
  if (dateStartIndex !== -1) {
    result.paycheckDates = firstLine.slice(dateStartIndex + 1)
      .filter(cell => cell && cell !== 'TOTAL' && cell.trim())
      .slice(0, 4); // Limit to 4 paycheck periods
  }

  let currentCategoryName = '';
  
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (line.length < 2) continue;

    const firstCol = line[0]?.trim();
    const secondCol = line[1]?.trim();

    // Skip summary rows
    if (firstCol?.includes('TOTAL') || firstCol?.includes('INCOME - OUTGO')) {
      continue;
    }

    // Check if this is a category header
    const categoryNames = [
      'INCOME', 'GIVING', 'SAVING', 'HOUSING', 'BILLS & UTILITIES', 
      'TRANSPORTATION', 'FOOD', 'SHOPPING', 'PERSONAL CARE', 
      'HEALTH & FITNESS', 'KIDS', 'TRAVEL', 'ENTERTAINMENT', 
      'MISC / Uncatagorized', 'EDUCATION'
    ];
    
    if (categoryNames.includes(firstCol)) {
      currentCategoryName = firstCol;
      continue;
    }

    // Check if this is an item row
    if (currentCategoryName && secondCol && secondCol !== 'CATEGORY') {
      const amounts = line.slice(2, 2 + result.paycheckDates.length)
        .map(val => {
          if (!val) return '0.00';
          // Remove currency symbols and clean the value
          const cleaned = val.replace(/[\$,]/g, '').trim();
          return cleaned || '0.00';
        });
      
      // Only add items that have some non-zero amounts
      if (amounts.some(amount => parseFloat(amount) > 0)) {
        result.items.push({
          categoryName: currentCategoryName,
          itemName: secondCol,
          amounts,
        });

        // Calculate totals
        const itemTotal = amounts.reduce((sum, amount) => sum + parseFloat(amount), 0);
        if (currentCategoryName === 'INCOME') {
          result.summary.totalIncome += itemTotal;
        } else {
          result.summary.totalOutgo += itemTotal;
        }
      }
    }
  }

  result.summary.remaining = result.summary.totalIncome - result.summary.totalOutgo;
  return result;
}

export function mapCategoryName(csvCategoryName: string): string {
  const categoryMapping: Record<string, string> = {
    'INCOME': 'Income',
    'GIVING': 'Giving',
    'SAVING': 'Saving',
    'HOUSING': 'Housing',
    'BILLS & UTILITIES': 'Bills & Utilities',
    'TRANSPORTATION': 'Transportation',
    'FOOD': 'Food',
    'SHOPPING': 'Shopping',
    'PERSONAL CARE': 'Personal Care',
    'HEALTH & FITNESS': 'Health & Fitness',
    'KIDS': 'Kids',
    'TRAVEL': 'Travel',
    'ENTERTAINMENT': 'Entertainment',
    'MISC / Uncatagorized': 'Miscellaneous',
    'EDUCATION': 'Education',
  };

  return categoryMapping[csvCategoryName] || csvCategoryName;
}

export function findMatchingCategory(csvCategoryName: string, categories: Category[]): Category | undefined {
  const mappedName = mapCategoryName(csvCategoryName);
  
  return categories.find(cat => 
    cat.name.toLowerCase() === mappedName.toLowerCase() ||
    cat.name.toLowerCase().includes(mappedName.toLowerCase()) ||
    mappedName.toLowerCase().includes(cat.name.toLowerCase())
  );
}