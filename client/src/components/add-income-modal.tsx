import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { BudgetPeriod, Category } from "@shared/schema";

const addIncomeSchema = z.object({
  name: z.string().min(1, "Income name is required"),
  amounts: z.array(z.string()).length(4),
});

type AddIncomeForm = z.infer<typeof addIncomeSchema>;

interface AddIncomeModalProps {
  isOpen: boolean;
  onClose: () => void;
  period: BudgetPeriod;
}

export default function AddIncomeModal({ isOpen, onClose, period }: AddIncomeModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: categories } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  const incomeCategory = categories?.find(cat => cat.type === "income");

  const form = useForm<AddIncomeForm>({
    resolver: zodResolver(addIncomeSchema),
    defaultValues: {
      name: "",
      amounts: ["0.00", "0.00", "0.00", "0.00"],
    },
  });

  const addIncomeMutation = useMutation({
    mutationFn: async (data: AddIncomeForm) => {
      if (!incomeCategory) throw new Error("Income category not found");
      
      const response = await fetch('/api/budget-items', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          periodId: period.id,
          categoryId: incomeCategory.id,
          name: data.name,
          amounts: data.amounts,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to add income');
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories-with-items", period.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/budget-summary", period.id] });
      toast({ title: "Income added successfully!" });
      form.reset();
      onClose();
    },
    onError: (error) => {
      console.error("Failed to add income:", error);
      toast({ 
        title: "Error", 
        description: "Failed to add income. Please try again.",
        variant: "destructive"
      });
    },
  });

  const handleSubmit = (data: AddIncomeForm) => {
    addIncomeMutation.mutate(data);
  };

  const handleAmountChange = (index: number, value: string) => {
    const amounts = [...form.getValues("amounts")];
    amounts[index] = value;
    form.setValue("amounts", amounts);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Add Income Item</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Income Name</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="e.g., Salary, Freelance, Side Income" 
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div>
              <Label className="text-sm font-medium mb-3 block">
                Income Amounts by Paycheck Period
              </Label>
              <div className="grid grid-cols-4 gap-4">
                {period.paycheckDates.map((date, index) => (
                  <div key={index}>
                    <Label className="text-xs text-gray-600 mb-1 block">
                      {date}
                    </Label>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={form.watch("amounts")[index]}
                      onChange={(e) => handleAmountChange(index, e.target.value)}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end space-x-3">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={addIncomeMutation.isPending}>
                {addIncomeMutation.isPending ? "Adding..." : "Add Income"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}