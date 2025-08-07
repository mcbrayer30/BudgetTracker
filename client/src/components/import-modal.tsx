import { useState, useRef } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { CloudUpload, Info, FileText, CheckCircle } from "lucide-react";
import { parseCSVContent, findMatchingCategory, type ImportResult } from "@/lib/csv-importer";
import { apiRequest } from "@/lib/queryClient";
import type { BudgetPeriod, Category } from "@shared/schema";

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  period: BudgetPeriod;
}

export default function ImportModal({ isOpen, onClose, period }: ImportModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [importPreview, setImportPreview] = useState<ImportResult | null>(null);
  const [step, setStep] = useState<'upload' | 'preview' | 'importing'>('upload');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: categories } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  const importMutation = useMutation({
    mutationFn: async (data: ImportResult) => {
      const promises = data.items.map(item => {
        const matchingCategory = findMatchingCategory(item.categoryName, categories || []);
        if (!matchingCategory) {
          throw new Error(`Category not found for: ${item.categoryName}`);
        }

        return apiRequest("POST", "/api/budget-items", {
          periodId: period.id,
          categoryId: matchingCategory.id,
          name: item.itemName,
          amounts: item.amounts,
        });
      });

      await Promise.all(promises);
      return { importedCount: data.items.length };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories-with-items", period.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/budget-summary", period.id] });
      toast({
        title: "Import Successful",
        description: `Successfully imported ${data.importedCount} budget items`,
      });
      handleClose();
    },
    onError: (error: any) => {
      toast({
        title: "Import Failed",
        description: error.message || "Failed to import CSV data. Please check the file format.",
        variant: "destructive",
      });
    },
  });

  const handleClose = () => {
    setSelectedFile(null);
    setIsDragOver(false);
    setImportPreview(null);
    setStep('upload');
    onClose();
  };

  const handleFileSelect = async (file: File) => {
    if (file.type === "text/csv" || file.name.endsWith(".csv")) {
      setSelectedFile(file);
      
      // Parse the CSV content for preview
      try {
        const content = await file.text();
        const parsed = parseCSVContent(content);
        setImportPreview(parsed);
        setStep('preview');
      } catch (error) {
        toast({
          title: "Parse Error",
          description: "Unable to parse CSV file. Please check the format.",
          variant: "destructive",
        });
      }
    } else {
      toast({
        title: "Invalid File Type",
        description: "Please select a CSV file",
        variant: "destructive",
      });
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleImport = () => {
    if (importPreview) {
      setStep('importing');
      importMutation.mutate(importPreview);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {step === 'upload' && "Import Budget Data"}
            {step === 'preview' && "Preview Import Data"}
            {step === 'importing' && "Importing..."}
          </DialogTitle>
        </DialogHeader>
        
        {step === 'upload' && (
          <div className="space-y-6">
            <div 
              className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors duration-200 ${
                isDragOver ? "border-primary bg-blue-50" : "border-gray-300 hover:border-primary"
              }`}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
            >
              <CloudUpload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              
              <div>
                <p className="text-lg font-medium text-gray-900 mb-2">Drop your CSV file here</p>
                <p className="text-sm text-gray-600 mb-4">or click to browse</p>
                <Button onClick={() => fileInputRef.current?.click()}>
                  Select File
                </Button>
              </div>
              
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                onChange={handleFileInputChange}
                className="hidden"
              />
            </div>
            
            <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
              <div className="flex items-start">
                <Info className="text-blue-500 mt-0.5 mr-3 h-5 w-5" />
                <div>
                  <h4 className="text-sm font-medium text-blue-900">CSV Format Requirements</h4>
                  <ul className="text-sm text-blue-700 mt-2 space-y-1">
                    <li>• First row should contain paycheck dates (2/3, 2/10, etc.)</li>
                    <li>• Categories should be grouped (INCOME, HOUSING, FOOD, etc.)</li>
                    <li>• Items should list amounts for each paycheck period</li>
                    <li>• Use the same format as your spreadsheet</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 'preview' && importPreview && (
          <div className="space-y-6">
            <div className="bg-green-50 border border-green-200 rounded-md p-4">
              <div className="flex items-center">
                <CheckCircle className="text-green-500 mr-3 h-5 w-5" />
                <div>
                  <h4 className="text-sm font-medium text-green-900">Import Preview</h4>
                  <p className="text-sm text-green-700">
                    Found {importPreview.items.length} budget items across {importPreview.paycheckDates.length} paycheck periods
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-blue-50 p-4 rounded-lg">
                <div className="text-sm text-gray-600">Total Income</div>
                <div className="text-xl font-bold text-green-600">
                  {formatCurrency(importPreview.summary.totalIncome)}
                </div>
              </div>
              <div className="bg-red-50 p-4 rounded-lg">
                <div className="text-sm text-gray-600">Total Expenses</div>
                <div className="text-xl font-bold text-red-600">
                  {formatCurrency(importPreview.summary.totalOutgo)}
                </div>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="text-sm text-gray-600">Net Amount</div>
                <div className="text-xl font-bold text-gray-900">
                  {formatCurrency(importPreview.summary.remaining)}
                </div>
              </div>
            </div>

            <div className="max-h-64 overflow-y-auto border rounded-lg">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 sticky top-0">
                  <tr>
                    <th className="text-left p-3 border-b">Category</th>
                    <th className="text-left p-3 border-b">Item</th>
                    <th className="text-right p-3 border-b">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {importPreview.items.map((item, index) => {
                    const total = item.amounts.reduce((sum, amount) => sum + parseFloat(amount), 0);
                    return (
                      <tr key={index} className="border-b">
                        <td className="p-3 text-gray-600">{item.categoryName}</td>
                        <td className="p-3">{item.itemName}</td>
                        <td className="p-3 text-right font-mono">{formatCurrency(total)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setStep('upload')}>
                Back
              </Button>
              <Button onClick={handleImport}>
                Import {importPreview.items.length} Items
              </Button>
            </div>
          </div>
        )}

        {step === 'importing' && (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-gray-600">Importing your budget data...</p>
          </div>
        )}

        {step === 'upload' && (
          <div className="flex justify-end">
            <Button variant="outline" onClick={handleClose}>
              Cancel
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
