import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Card, CardContent } from "@/components/ui/card";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { BudgetPeriod, Category } from "@shared/schema";

const addIncomeSchema = z.object({
  name: z.string().min(1, "Income name is required"),
  frequency: z.enum(["weekly", "biweekly", "monthly", "custom"]),
  totalAmount: z.string().min(1, "Amount is required"),
  payWeek: z.string().optional(), // For monthly: which week of the month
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
      frequency: "biweekly",
      totalAmount: "",
      payWeek: "1",
      amounts: ["0.00", "0.00", "0.00", "0.00"],
    },
  });

  const frequency = form.watch("frequency");
  const totalAmount = form.watch("totalAmount");
  const payWeek = form.watch("payWeek");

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

  // Auto-calculate amounts based on frequency
  const calculateAmounts = React.useCallback(() => {
    const amount = parseFloat(totalAmount) || 0;
    const newAmounts = ["0.00", "0.00", "0.00", "0.00"];

    if (frequency === "weekly") {
      // Each week gets the full amount
      newAmounts.fill(amount.toFixed(2));
    } else if (frequency === "biweekly") {
      // Every other week gets the amount (assuming starting with week 1)
      newAmounts[0] = amount.toFixed(2);
      newAmounts[2] = amount.toFixed(2);
    } else if (frequency === "monthly") {
      // Only the selected week gets the amount
      const weekIndex = parseInt(payWeek || "1") - 1;
      if (weekIndex >= 0 && weekIndex < 4) {
        newAmounts[weekIndex] = amount.toFixed(2);
      }
    }

    form.setValue("amounts", newAmounts);
  }, [frequency, totalAmount, payWeek, form]);

  // Auto-calculate when frequency, amount, or pay week changes
  React.useEffect(() => {
    if (frequency !== "custom" && totalAmount) {
      calculateAmounts();
    }
  }, [frequency, totalAmount, payWeek, calculateAmounts]);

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

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="frequency"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Payment Frequency</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select frequency" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="weekly">Weekly</SelectItem>
                        <SelectItem value="biweekly">Bi-weekly</SelectItem>
                        <SelectItem value="monthly">Monthly</SelectItem>
                        <SelectItem value="custom">Custom</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="totalAmount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Amount per Payment</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0.00"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {frequency === "monthly" && (
              <FormField
                control={form.control}
                name="payWeek"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Which week of the month?</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select week" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="1">Week 1 ({period.paycheckDates[0]})</SelectItem>
                        <SelectItem value="2">Week 2 ({period.paycheckDates[1]})</SelectItem>
                        <SelectItem value="3">Week 3 ({period.paycheckDates[2]})</SelectItem>
                        <SelectItem value="4">Week 4 ({period.paycheckDates[3]})</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {frequency !== "custom" && (
              <Card className="bg-blue-50 border-blue-200">
                <CardContent className="p-4">
                  <div className="text-sm text-blue-800">
                    <strong>Preview:</strong> Based on your selection, the amounts will be distributed as:
                  </div>
                  <div className="grid grid-cols-4 gap-2 mt-2 text-xs">
                    {period.paycheckDates.map((date, index) => (
                      <div key={index} className="text-center">
                        <div className="text-gray-600">{date}</div>
                        <div className="font-medium">${form.watch("amounts")[index]}</div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            <div>
              <Label className="text-sm font-medium mb-3 block">
                Income Amounts by Paycheck Period
                {frequency === "custom" && (
                  <span className="text-gray-500 ml-2">(Manual Entry)</span>
                )}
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
                      disabled={frequency !== "custom"}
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