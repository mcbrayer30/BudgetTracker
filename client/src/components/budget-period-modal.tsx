import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Plus, X } from "lucide-react";

interface BudgetPeriodModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function BudgetPeriodModal({ isOpen, onClose }: BudgetPeriodModalProps) {
  const [name, setName] = useState("");
  const [year, setYear] = useState(new Date().getFullYear().toString());
  const [month, setMonth] = useState((new Date().getMonth() + 1).toString());
  const [paycheckDates, setPaycheckDates] = useState<string[]>(["", "", "", ""]);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const createPeriodMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest("POST", "/api/budget-periods", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/budget-periods"] });
      toast({
        title: "Success",
        description: "Budget period created successfully",
      });
      handleClose();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create budget period",
        variant: "destructive",
      });
    },
  });

  const handleClose = () => {
    setName("");
    setYear(new Date().getFullYear().toString());
    setMonth((new Date().getMonth() + 1).toString());
    setPaycheckDates(["", "", "", ""]);
    onClose();
  };

  const handlePaycheckDateChange = (index: number, value: string) => {
    const newDates = [...paycheckDates];
    newDates[index] = value;
    setPaycheckDates(newDates);
  };

  const addPaycheckDate = () => {
    if (paycheckDates.length < 6) {
      setPaycheckDates([...paycheckDates, ""]);
    }
  };

  const removePaycheckDate = (index: number) => {
    if (paycheckDates.length > 2) {
      const newDates = paycheckDates.filter((_, i) => i !== index);
      setPaycheckDates(newDates);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const filteredDates = paycheckDates.filter(date => date.trim());
    
    if (!name.trim() || filteredDates.length < 2) {
      toast({
        title: "Validation Error",
        description: "Please provide a name and at least 2 paycheck dates",
        variant: "destructive",
      });
      return;
    }

    createPeriodMutation.mutate({
      name: name.trim(),
      year: parseInt(year),
      month: parseInt(month),
      paycheckDates: filteredDates,
    });
  };

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Create New Budget Period</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="name">Period Name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., March 2024"
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="month">Month</Label>
              <select
                id="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {monthNames.map((monthName, index) => (
                  <option key={index} value={index + 1}>
                    {monthName}
                  </option>
                ))}
              </select>
            </div>
            
            <div>
              <Label htmlFor="year">Year</Label>
              <Input
                id="year"
                type="number"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                min="2020"
                max="2030"
              />
            </div>
          </div>
          
          <div>
            <div className="flex items-center justify-between mb-2">
              <Label>Paycheck Dates</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addPaycheckDate}
                disabled={paycheckDates.length >= 6}
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Date
              </Button>
            </div>
            
            <div className="space-y-2">
              {paycheckDates.map((date, index) => (
                <div key={index} className="flex items-center space-x-2">
                  <Input
                    value={date}
                    onChange={(e) => handlePaycheckDateChange(index, e.target.value)}
                    placeholder={`${month}/${(index + 1) * 7}`}
                    className="flex-1"
                  />
                  {paycheckDates.length > 2 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removePaycheckDate(index)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Enter dates like: 3/7, 3/14, 3/21, 3/28
            </p>
          </div>
          
          <div className="flex justify-end space-x-3 pt-4">
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={createPeriodMutation.isPending}
            >
              {createPeriodMutation.isPending ? "Creating..." : "Create Period"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}