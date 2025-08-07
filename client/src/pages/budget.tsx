import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Upload, Download, Wallet, Plus, Calendar, Grid3X3, BarChart3 } from "lucide-react";
import BudgetOverview from "@/components/budget-overview";
import CategorySection from "@/components/category-section";
import WeeklyBreakdown from "@/components/weekly-breakdown";
import QuickAddModal from "@/components/quick-add-modal";
import ImportModal from "@/components/import-modal";
import BudgetPeriodModal from "@/components/budget-period-modal";
import type { BudgetPeriod } from "@shared/schema";

export default function Budget() {
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>("");
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isPeriodModalOpen, setIsPeriodModalOpen] = useState(false);

  const { data: periods, isLoading: periodsLoading } = useQuery<BudgetPeriod[]>({
    queryKey: ["/api/budget-periods"],
  });

  const selectedPeriod = periods?.find(p => p.id === selectedPeriodId) || periods?.[0];

  // Auto-select first period when periods load
  if (periods && periods.length > 0 && !selectedPeriodId) {
    setSelectedPeriodId(periods[0].id);
  }

  const handleExport = async () => {
    if (!selectedPeriod) return;
    
    try {
      const response = await fetch(`/api/export-csv/${selectedPeriod.id}`);
      if (!response.ok) throw new Error("Export failed");
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${selectedPeriod.name.replace(/\s+/g, "_")}_Budget.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error("Export failed:", error);
    }
  };

  if (periodsLoading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600">Loading budget data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface font-inter text-gray-800">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Wallet className="text-primary text-2xl" />
                <h1 className="text-xl font-semibold text-gray-900">Budget Tracker Pro</h1>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              {/* Period Selector */}
              <div className="flex items-center space-x-2">
                <label className="text-sm font-medium text-gray-700">Budget Period:</label>
                <Select value={selectedPeriodId} onValueChange={setSelectedPeriodId}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Select period" />
                  </SelectTrigger>
                  <SelectContent>
                    {periods?.map((period) => (
                      <SelectItem key={period.id} value={period.id}>
                        {period.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsPeriodModalOpen(true)}
                  title="Create New Period"
                >
                  <Calendar className="h-4 w-4" />
                </Button>
              </div>
              
              {/* Import/Export Actions */}
              <div className="flex items-center space-x-2">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setIsImportOpen(true)}
                >
                  <Upload className="mr-2 h-4 w-4" />
                  Import CSV
                </Button>
                <Button 
                  size="sm"
                  onClick={handleExport}
                  disabled={!selectedPeriod}
                >
                  <Download className="mr-2 h-4 w-4" />
                  Export
                </Button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {selectedPeriod ? (
          <>
            <BudgetOverview period={selectedPeriod} />
            
            <Tabs defaultValue="categories" className="mt-8">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="categories" className="flex items-center gap-2">
                  <Grid3X3 className="h-4 w-4" />
                  Category View
                </TabsTrigger>
                <TabsTrigger value="weekly" className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4" />
                  Weekly Breakdown
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="categories" className="mt-6">
                <CategorySection periodId={selectedPeriod.id} period={selectedPeriod} />
              </TabsContent>
              
              <TabsContent value="weekly" className="mt-6">
                <WeeklyBreakdown period={selectedPeriod} />
              </TabsContent>
            </Tabs>
          </>
        ) : (
          <div className="text-center py-12">
            <div className="max-w-md mx-auto">
              <Wallet className="mx-auto h-16 w-16 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Budget Periods</h3>
              <p className="text-gray-600 mb-6">Create your first budget period to start tracking your finances.</p>
              <Button onClick={() => setIsPeriodModalOpen(true)}>
                <Calendar className="mr-2 h-4 w-4" />
                Create Budget Period
              </Button>
            </div>
          </div>
        )}

        {/* Quick Add FAB */}
        <div className="fixed bottom-6 right-6">
          <Button 
            className="rounded-full w-14 h-14 shadow-lg"
            onClick={() => setIsQuickAddOpen(true)}
            disabled={!selectedPeriod}
          >
            <Plus className="h-6 w-6" />
          </Button>
        </div>
      </main>

      {/* Modals */}
      {selectedPeriod && (
        <>
          <QuickAddModal 
            isOpen={isQuickAddOpen}
            onClose={() => setIsQuickAddOpen(false)}
            period={selectedPeriod}
          />
          <ImportModal 
            isOpen={isImportOpen}
            onClose={() => setIsImportOpen(false)}
            period={selectedPeriod}
          />
        </>
      )}
      
      <BudgetPeriodModal
        isOpen={isPeriodModalOpen}
        onClose={() => setIsPeriodModalOpen(false)}
      />
    </div>
  );
}
