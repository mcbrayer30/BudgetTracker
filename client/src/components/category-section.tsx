import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChevronDown, Edit, Plus, DollarSign } from "lucide-react";
import { cn } from "@/lib/utils";
import EditItemModal from "@/components/edit-item-modal";
import AddIncomeModal from "@/components/add-income-modal";
import type { CategoryWithItems, BudgetItem, BudgetPeriod } from "@shared/schema";

interface CategorySectionProps {
  periodId: string;
  period: BudgetPeriod;
}

export default function CategorySection({ periodId, period }: CategorySectionProps) {
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [editingItem, setEditingItem] = useState<BudgetItem | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isAddIncomeOpen, setIsAddIncomeOpen] = useState(false);

  const { data: categoriesWithItems, isLoading } = useQuery<CategoryWithItems[]>({
    queryKey: ["/api/categories-with-items", periodId],
  });

  // Auto-expand categories that have items
  React.useEffect(() => {
    if (categoriesWithItems) {
      const categoriesWithData = categoriesWithItems
        .filter(cat => cat.items.length > 0)
        .map(cat => cat.id);
      setExpandedCategories(new Set(categoriesWithData));
    }
  }, [categoriesWithItems]);

  const toggleCategory = (categoryId: string) => {
    const newExpanded = new Set(expandedCategories);
    if (newExpanded.has(categoryId)) {
      newExpanded.delete(categoryId);
    } else {
      newExpanded.add(categoryId);
    }
    setExpandedCategories(newExpanded);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const getCategoryBgColor = (type: string) => {
    return type === "income" ? "bg-green-50" : "bg-gray-50";
  };

  const getCategoryTotal = (category: CategoryWithItems) => {
    return category.items.reduce((total, item) => {
      return total + item.amounts.reduce((sum, amount) => sum + parseFloat(amount), 0);
    }, 0);
  };

  const handleEditItem = (item: BudgetItem) => {
    setEditingItem(item);
    setIsEditModalOpen(true);
  };

  const handleCloseEditModal = () => {
    setEditingItem(null);
    setIsEditModalOpen(false);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        {[1, 2, 3, 4, 5].map((i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-6">
              <div className="h-16 bg-gray-200 rounded"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {categoriesWithItems?.map((category) => {
        const isExpanded = expandedCategories.has(category.id);
        const categoryTotal = getCategoryTotal(category);
        
        return (
          <Card key={category.id} className="overflow-hidden">
            <div 
              className={cn(
                "px-6 py-4 border-b border-gray-200 cursor-pointer",
                getCategoryBgColor(category.type)
              )}
              onClick={() => toggleCategory(category.id)}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div 
                    className="w-8 h-8 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: category.color }}
                  >
                    <i className={`${category.icon} text-white text-sm`} />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">{category.name}</h3>
                    <p className="text-sm text-gray-600">{category.items.length} items</p>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <div className="text-right">
                    <div 
                      className="text-lg font-bold font-mono"
                      style={{ color: category.color }}
                    >
                      {formatCurrency(categoryTotal)}
                    </div>
                    <div className="text-sm text-gray-500">
                      {category.type === "income" ? "total income" : "of budget"}
                    </div>
                  </div>
                  <ChevronDown 
                    className={cn(
                      "text-gray-400 transform transition-transform duration-200",
                      isExpanded && "rotate-180"
                    )}
                  />
                </div>
              </div>
            </div>
            
            {isExpanded && (
              <CardContent className="p-6">
                <div className="space-y-4">
                  {category.items.length > 0 ? (
                    category.items.map((item) => {
                      const itemTotal = item.amounts.reduce((sum, amount) => sum + parseFloat(amount), 0);
                      
                      return (
                        <div key={item.id} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-b-0">
                          <div className="flex items-center space-x-3">
                            <div 
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: category.color }}
                            />
                            <span className="text-gray-900 font-medium">{item.name}</span>
                          </div>
                          <div className="flex items-center space-x-8 font-mono text-sm">
                            {item.amounts.map((amount, index) => (
                              <div key={index} className="text-center min-w-16">
                                <div className="text-gray-600 text-xs">{period.paycheckDates[index]}</div>
                                <div className="font-medium">{formatCurrency(parseFloat(amount))}</div>
                              </div>
                            ))}
                            <div className="text-center min-w-20">
                              <div className="text-gray-600 text-xs">Total</div>
                              <div 
                                className="font-bold"
                                style={{ color: category.color }}
                              >
                                {formatCurrency(itemTotal)}
                              </div>
                            </div>
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => handleEditItem(item)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      No items in this category yet
                    </div>
                  )}
                  
                  {category.type === "income" ? (
                    <Button 
                      variant="ghost" 
                      className="mt-4 text-primary hover:text-blue-700"
                      onClick={() => setIsAddIncomeOpen(true)}
                    >
                      <DollarSign className="mr-2 h-4 w-4" />
                      Add Income
                    </Button>
                  ) : (
                    <Button 
                      variant="ghost" 
                      className="mt-4 text-primary hover:text-blue-700"
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      Add {category.name} Item
                    </Button>
                  )}
                </div>
              </CardContent>
            )}
          </Card>
        );
      })}
      
      <EditItemModal
        isOpen={isEditModalOpen}
        onClose={handleCloseEditModal}
        item={editingItem}
        period={period}
      />
      
      <AddIncomeModal
        isOpen={isAddIncomeOpen}
        onClose={() => setIsAddIncomeOpen(false)}
        period={period}
      />
    </div>
  );
}
