export interface ParsedBudgetData {
  categories: {
    name: string;
    items: {
      name: string;
      amounts: string[];
    }[];
  }[];
  paycheckDates: string[];
}

export function parseCSV(csvContent: string): ParsedBudgetData {
  const lines = csvContent.split('\n').map(line => 
    line.split(',').map(cell => cell.trim().replace(/^"|"$/g, ''))
  );

  const result: ParsedBudgetData = {
    categories: [],
    paycheckDates: [],
  };

  // Parse paycheck dates from first line
  const firstLine = lines[0];
  const dateStartIndex = firstLine.findIndex(cell => cell.includes('==>'));
  if (dateStartIndex !== -1) {
    result.paycheckDates = firstLine.slice(dateStartIndex + 1)
      .filter(cell => cell && cell !== 'TOTAL')
      .slice(0, 4); // Limit to 4 paycheck periods
  }

  let currentCategory: { name: string; items: { name: string; amounts: string[] }[] } | null = null;

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (line.length < 2) continue;

    const firstCol = line[0]?.trim();
    const secondCol = line[1]?.trim();

    // Check if this is a category header
    if (firstCol && !secondCol && !firstCol.includes('TOTAL') && !firstCol.includes('INCOME - OUTGO')) {
      currentCategory = {
        name: firstCol,
        items: [],
      };
      result.categories.push(currentCategory);
      continue;
    }

    // Check if this is an item row
    if (currentCategory && secondCol && !['CATEGORY', 'Amount'].includes(secondCol)) {
      const amounts = line.slice(2, 2 + result.paycheckDates.length)
        .map(val => val?.replace(/[\$,]/g, '') || '0.00');
      
      currentCategory.items.push({
        name: secondCol,
        amounts,
      });
    }
  }

  return result;
}

export function generateCSV(data: any): string {
  // This would generate CSV content from the budget data
  // Implementation would format the data back into CSV structure
  return '';
}
