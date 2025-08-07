import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { BudgetPeriod, Category } from "@shared/schema";

interface QuickAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  period: BudgetPeriod;
}

export default function QuickAddModal({ isOpen, onClose, period }: QuickAddModalProps) {
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [amounts, setAmounts] = useState<string[]>(new Array(period.paycheckDates.length).fill("0.00"));
  const [selectedDateIndex, setSelectedDateIndex] = useState<number>(0);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: categories } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  const createItemMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest("POST", "/api/budget-items", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories-with-items", period.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/budget-summary", period.id] });
      toast({
        title: "Success",
        description: "Budget item added successfully",
      });
      handleClose();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add budget item",
        variant: "destructive",
      });
    },
  });

  const handleClose = () => {
    setSelectedCategoryId("");
    setDescription("");
    setAmounts(new Array(period.paycheckDates.length).fill("0.00"));
    setSelectedDateIndex(0);
    onClose();
  };

  const handleAmountChange = (value: string) => {
    const newAmounts = [...amounts];
    newAmounts[selectedDateIndex] = value;
    setAmounts(newAmounts);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedCategoryId || !description.trim()) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    createItemMutation.mutate({
      periodId: period.id,
      categoryId: selectedCategoryId,
      name: description.trim(),
      amounts,
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Quick Add Transaction</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="category">Category</Label>
            <Select value={selectedCategoryId} onValueChange={setSelectedCategoryId}>
              <SelectTrigger>
                <SelectValue placeholder="Select Category" />
              </SelectTrigger>
              <SelectContent>
                {categories?.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    <div className="flex items-center space-x-2">
                      <i className={`${category.icon} text-sm`} style={{ color: category.color }} />
                      <span>{category.name}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <div>
            <Label htmlFor="description">Description</Label>
            <Input
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter description"
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="amount">Amount</Label>
              <Input
                id="amount"
                type="number"
                step="0.01"
                value={amounts[selectedDateIndex]}
                onChange={(e) => handleAmountChange(e.target.value)}
                placeholder="0.00"
                className="font-mono"
              />
            </div>
            
            <div>
              <Label htmlFor="date">Date</Label>
              <Select value={selectedDateIndex.toString()} onValueChange={(value) => setSelectedDateIndex(parseInt(value))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {period.paycheckDates.map((date, index) => (
                    <SelectItem key={index} value={index.toString()}>
                      {date}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="flex justify-end space-x-3 pt-4">
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={createItemMutation.isPending}
            >
              {createItemMutation.isPending ? "Saving..." : "Save Transaction"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
