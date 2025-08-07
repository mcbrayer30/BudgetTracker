import { useState, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { CloudUpload, Info } from "lucide-react";
import type { BudgetPeriod } from "@shared/schema";

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  period: BudgetPeriod;
}

export default function ImportModal({ isOpen, onClose, period }: ImportModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const importMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      
      const response = await fetch(`/api/import-csv/${period.id}`, {
        method: "POST",
        body: formData,
      });
      
      if (!response.ok) {
        throw new Error("Import failed");
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories-with-items", period.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/budget-summary", period.id] });
      toast({
        title: "Import Successful",
        description: data.message,
      });
      handleClose();
    },
    onError: () => {
      toast({
        title: "Import Failed",
        description: "Failed to import CSV data. Please check the file format.",
        variant: "destructive",
      });
    },
  });

  const handleClose = () => {
    setSelectedFile(null);
    setIsDragOver(false);
    onClose();
  };

  const handleFileSelect = (file: File) => {
    if (file.type === "text/csv" || file.name.endsWith(".csv") || file.name.endsWith(".xlsx")) {
      setSelectedFile(file);
    } else {
      toast({
        title: "Invalid File Type",
        description: "Please select a CSV or Excel file",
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
    if (selectedFile) {
      importMutation.mutate(selectedFile);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Import Budget Data</DialogTitle>
        </DialogHeader>
        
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
            
            {selectedFile ? (
              <div>
                <p className="text-lg font-medium text-gray-900 mb-2">File Selected</p>
                <p className="text-sm text-gray-600 mb-4">{selectedFile.name}</p>
                <Button 
                  variant="outline" 
                  onClick={() => fileInputRef.current?.click()}
                >
                  Choose Different File
                </Button>
              </div>
            ) : (
              <div>
                <p className="text-lg font-medium text-gray-900 mb-2">Drop your CSV file here</p>
                <p className="text-sm text-gray-600 mb-4">or click to browse</p>
                <Button onClick={() => fileInputRef.current?.click()}>
                  Select File
                </Button>
              </div>
            )}
            
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xlsx"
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
                  <li>• First row should contain paycheck dates</li>
                  <li>• Categories should be grouped by type</li>
                  <li>• Amount columns should follow date columns</li>
                  <li>• Use the same format as your exported budget</li>
                </ul>
              </div>
            </div>
          </div>
          
          <div className="flex justify-end space-x-3">
            <Button variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button 
              onClick={handleImport} 
              disabled={!selectedFile || importMutation.isPending}
            >
              {importMutation.isPending ? "Importing..." : "Import Data"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
