import { useState, useRef } from "react";
import { Upload, File, CheckCircle2, X, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";

export function FileUpload() {
  const [file, setFile] = useState<File | null>(null);
  const [source, setSource] = useState<string>("");
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && droppedFile.name.endsWith(".csv")) {
      setFile(droppedFile);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile && selectedFile.name.endsWith(".csv")) {
      setFile(selectedFile);
    }
  };

  const handleRemoveFile = () => {
    setFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const processCapitalOnTap = (csvText: string): string => {
    const lines = csvText.split("\n");
    const outputRows: string[] = [["Date", "Reference/Description", "Amount"].join(",")];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      const columns = line.split(",");
      
      if (columns.length < 4) continue;

      const authorisationDate = columns[1]?.trim() || "";
      const description = columns[2]?.trim() || "";
      const amount = columns[3]?.trim() || "";

      if (authorisationDate && description && amount) {
        const escapedDescription = description.includes(",") 
          ? `"${description}"` 
          : description;
        
        outputRows.push([authorisationDate, escapedDescription, amount].join(","));
      }
    }

    return outputRows.join("\n");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !source) return;

    setIsProcessing(true);

    try {
      const text = await file.text();
      const processedCsv = processCapitalOnTap(text);

      const blob = new Blob([processedCsv], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `crunch-formatted-${file.name}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error processing file:", error);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Card className="w-full max-w-2xl p-8 shadow-elevated">
      <form onSubmit={handleSubmit} className="space-y-8">
        <div className="space-y-2">
          <h2 className="font-heading text-2xl font-bold text-foreground">
            Remap CSV for Crunch
          </h2>
          <p className="text-muted-foreground">
            Upload a CSV file and select your data source to remap for Crunch import.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="source" className="text-sm font-semibold">
            Data Source
          </Label>
          <Select value={source} onValueChange={setSource}>
            <SelectTrigger id="source" className="w-full">
              <SelectValue placeholder="Select data source" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="capital-on-tap">Capital On Tap</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label className="text-sm font-semibold">CSV File</Label>
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`relative rounded-lg border-2 border-dashed transition-colors ${
              isDragging
                ? "border-primary bg-primary/5"
                : file
                ? "border-primary bg-primary/5"
                : "border-border bg-muted/30 hover:border-muted-foreground/30"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleFileSelect}
              className="sr-only"
              id="file-upload"
            />

            {!file ? (
              <label
                htmlFor="file-upload"
                className="flex cursor-pointer flex-col items-center justify-center px-6 py-12 text-center"
              >
                <Upload className="mb-4 h-12 w-12 text-muted-foreground" />
                <p className="mb-2 text-sm font-medium text-foreground">
                  Drop your CSV file here, or click to browse
                </p>
                <p className="text-xs text-muted-foreground">
                  Accepts CSV files only
                </p>
              </label>
            ) : (
              <div className="flex items-center justify-between px-6 py-6">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-primary/10 p-2">
                    <File className="h-6 w-6 text-primary" />
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-medium text-foreground">
                      {file.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {(file.size / 1024).toFixed(2)} KB
                    </p>
                  </div>
                  <CheckCircle2 className="h-5 w-5 text-primary" />
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={handleRemoveFile}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>
            )}
          </div>
        </div>

        <Button
          type="submit"
          disabled={!file || !source || isProcessing}
          className="w-full font-semibold"
          size="lg"
        >
          {isProcessing ? (
            <>Processing...</>
          ) : (
            <>
              <Download className="mr-2 h-5 w-5" />
              Process & Download
            </>
          )}
        </Button>
      </form>
    </Card>
  );
}