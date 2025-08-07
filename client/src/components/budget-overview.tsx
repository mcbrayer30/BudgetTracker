import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { TrendingUp, TrendingDown, Wallet, BarChart3 } from "lucide-react";
import type { BudgetPeriod, BudgetSummary } from "@shared/schema";

interface BudgetOverviewProps {
  period: BudgetPeriod;
}

export default function BudgetOverview({ period }: BudgetOverviewProps) {
  const { data: summary } = useQuery<BudgetSummary>({
    queryKey: ["/api/budget-summary", period.id],
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const budgetHealthPercentage = summary?.totalIncome 
    ? Math.max(0, Math.min(100, ((summary.totalIncome - summary.totalOutgo) / summary.totalIncome) * 100))
    : 0;

  const budgetHealthStatus = budgetHealthPercentage >= 80 ? "Excellent" : 
                           budgetHealthPercentage >= 60 ? "Good" :
                           budgetHealthPercentage >= 40 ? "Fair" : "Needs Attention";

  const budgetHealthColor = budgetHealthPercentage >= 80 ? "text-secondary" :
                           budgetHealthPercentage >= 60 ? "text-blue-600" :
                           budgetHealthPercentage >= 40 ? "text-yellow-600" : "text-error";

  return (
    <div className="space-y-6 mb-8">
      {/* Paycheck Periods */}
      <Card>
        <CardContent className="p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <BarChart3 className="mr-2 text-primary" />
            Paycheck Periods
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {period.paycheckDates.map((date, index) => (
              <div key={date} className="bg-gray-50 rounded-lg p-4 text-center">
                <div className="text-sm text-gray-600 mb-1">Week of</div>
                <div className="text-lg font-semibold text-gray-900">{date}</div>
                <div className="text-sm text-gray-500 mt-1">
                  {summary ? formatCurrency(summary.paycheckTotals[index] || 0) : "$0.00"}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Income</p>
                <p className="text-2xl font-bold text-secondary font-mono">
                  {summary ? formatCurrency(summary.totalIncome) : "$0.00"}
                </p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <TrendingUp className="text-secondary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Outgo</p>
                <p className="text-2xl font-bold text-error font-mono">
                  {summary ? formatCurrency(summary.totalOutgo) : "$0.00"}
                </p>
              </div>
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                <TrendingDown className="text-error" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Remaining</p>
                <p className="text-2xl font-bold text-gray-900 font-mono">
                  {summary ? formatCurrency(summary.remaining) : "$0.00"}
                </p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <Wallet className="text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Budget Health</p>
                <p className={`text-sm font-medium ${budgetHealthColor}`}>{budgetHealthStatus}</p>
                <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                  <div 
                    className="bg-secondary h-2 rounded-full transition-all duration-300" 
                    style={{ width: `${budgetHealthPercentage}%` }}
                  />
                </div>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <BarChart3 className="text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
