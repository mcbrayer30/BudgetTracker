import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { DollarSign, TrendingUp, TrendingDown } from "lucide-react";
import type { BudgetPeriod, CategoryWithItems } from "@shared/schema";

interface WeeklyBreakdownProps {
  period: BudgetPeriod;
}

export default function WeeklyBreakdown({ period }: WeeklyBreakdownProps) {
  const { data: categoriesWithItems, isLoading } = useQuery<CategoryWithItems[]>({
    queryKey: ["/api/categories-with-items", period.id],
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(4)].map((_, index) => (
          <div key={index} className="h-32 bg-gray-100 rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  // Calculate weekly totals and items for each paycheck period
  const weeklyData = period.paycheckDates.map((date, weekIndex) => {
    let weeklyIncome = 0;
    let weeklyExpenses = 0;
    const weeklyItems: Array<{ name: string; amount: number; category: string; type: "income" | "expense" }> = [];

    categoriesWithItems?.forEach(category => {
      category.items.forEach(item => {
        const amount = parseFloat(item.amounts[weekIndex] || "0");
        if (amount > 0) {
          weeklyItems.push({
            name: item.name,
            amount,
            category: category.name,
            type: category.type === "income" ? "income" : "expense"
          });

          if (category.type === "income") {
            weeklyIncome += amount;
          } else {
            weeklyExpenses += amount;
          }
        }
      });
    });

    const netAmount = weeklyIncome - weeklyExpenses;

    return {
      date,
      weekIndex,
      income: weeklyIncome,
      expenses: weeklyExpenses,
      net: netAmount,
      items: weeklyItems.sort((a, b) => b.amount - a.amount), // Sort by amount descending
    };
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">Weekly Breakdown</h2>
        <Badge variant="outline" className="text-sm">
          {period.name}
        </Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {weeklyData.map((week) => (
          <Card key={week.weekIndex} className="relative">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center justify-between text-lg">
                <span>Week {week.weekIndex + 1}</span>
                <Badge variant="secondary" className="text-xs">
                  {week.date}
                </Badge>
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Weekly Summary */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center">
                    <TrendingUp className="h-4 w-4 text-green-600 mr-1" />
                    <span className="text-gray-600">Income</span>
                  </div>
                  <span className="font-medium text-green-600">
                    ${week.income.toFixed(2)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center">
                    <TrendingDown className="h-4 w-4 text-red-600 mr-1" />
                    <span className="text-gray-600">Expenses</span>
                  </div>
                  <span className="font-medium text-red-600">
                    ${week.expenses.toFixed(2)}
                  </span>
                </div>

                <Separator />

                <div className="flex items-center justify-between font-medium">
                  <div className="flex items-center">
                    <DollarSign className="h-4 w-4 mr-1" />
                    <span>Net</span>
                  </div>
                  <span className={week.net >= 0 ? "text-green-600" : "text-red-600"}>
                    ${week.net.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Budget Items for this week */}
              {week.items.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-medium text-gray-700 border-t pt-2">
                    Budget Items ({week.items.length})
                  </h4>
                  <div className="space-y-1 max-h-40 overflow-y-auto">
                    {week.items.map((item, index) => (
                      <div 
                        key={index}
                        className="flex items-center justify-between text-xs p-2 bg-gray-50 rounded"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{item.name}</p>
                          <p className="text-gray-500 truncate">{item.category}</p>
                        </div>
                        <span className={`font-medium ml-2 ${
                          item.type === "income" ? "text-green-600" : "text-gray-900"
                        }`}>
                          ${item.amount.toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {week.items.length === 0 && (
                <div className="text-center py-4 text-gray-500 text-sm border-t">
                  No budget items for this week
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}