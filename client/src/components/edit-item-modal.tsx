import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { BudgetItem, BudgetPeriod } from "@shared/schema";

interface EditItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: BudgetItem | null;
  period: BudgetPeriod;
}

export default function EditItemModal({ isOpen, onClose, item, period }: EditItemModalProps) {
  const [name, setName] = useState("");
  const [amounts, setAmounts] = useState<string[]>([]);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (item && period) {
      setName(item.name);
      setAmounts([...item.amounts]);
    } else if (period) {
      setName("");
      setAmounts(new Array(period.paycheckDates.length).fill("0.00"));
    }
  }, [item, period]);

  const updateItemMutation = useMutation({
    mutationFn: async (data: any) => {
      if (!item) throw new Error("No item to update");
      return apiRequest("PUT", `/api/budget-items/${item.id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories-with-items", period.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/budget-summary", period.id] });
      toast({
        title: "Success",
        description: "Budget item updated successfully",
      });
      handleClose();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update budget item",
        variant: "destructive",
      });
    },
  });

  const deleteItemMutation = useMutation({
    mutationFn: async () => {
      if (!item) throw new Error("No item to delete");
      return apiRequest("DELETE", `/api/budget-items/${item.id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories-with-items", period.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/budget-summary", period.id] });
      toast({
        title: "Success",
        description: "Budget item deleted successfully",
      });
      handleClose();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete budget item",
        variant: "destructive",
      });
    },
  });

  const handleClose = () => {
    setName("");
    setAmounts([]);
    onClose();
  };

  const handleAmountChange = (index: number, value: string) => {
    const newAmounts = [...amounts];
    newAmounts[index] = value;
    setAmounts(newAmounts);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name.trim()) {
      toast({
        title: "Validation Error",
        description: "Please enter a name for the budget item",
        variant: "destructive",
      });
      return;
    }

    updateItemMutation.mutate({
      name: name.trim(),
      amounts,
    });
  };

  const handleDelete = () => {
    if (window.confirm("Are you sure you want to delete this budget item?")) {
      deleteItemMutation.mutate();
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const totalAmount = amounts.reduce((sum, amount) => sum + parseFloat(amount || "0"), 0);

  if (!item || !period) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit Budget Item</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="name">Item Name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter item name"
            />
          </div>
          
          <div>
            <Label>Amounts by Paycheck Period</Label>
            <div className="grid grid-cols-2 gap-3 mt-2">
              {period.paycheckDates.map((date, index) => (
                <div key={index}>
                  <Label className="text-xs text-gray-600">{date}</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={amounts[index] || "0.00"}
                    onChange={(e) => handleAmountChange(index, e.target.value)}
                    placeholder="0.00"
                    className="font-mono text-sm"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="bg-gray-50 p-3 rounded-lg">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-gray-700">Total Amount:</span>
              <span className="text-lg font-bold text-gray-900 font-mono">
                {formatCurrency(totalAmount)}
              </span>
            </div>
          </div>
          
          <div className="flex justify-between pt-4">
            <Button 
              type="button" 
              variant="destructive" 
              onClick={handleDelete}
              disabled={deleteItemMutation.isPending}
            >
              {deleteItemMutation.isPending ? "Deleting..." : "Delete Item"}
            </Button>
            
            <div className="space-x-3">
              <Button type="button" variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={updateItemMutation.isPending}
              >
                {updateItemMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}