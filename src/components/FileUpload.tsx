import { useState, useRef } from "react";
import { Upload, File, CheckCircle2, X, Download, RotateCcw, Trash2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

interface CrunchRow {
  date: string;
  reference: string;
  paidIn: string;
  paidOut: string;
}

export function FileUpload() {
  const [file, setFile] = useState<File | null>(null);
  const [source, setSource] = useState<string>("capital-on-tap");
  const [isDragging, setIsDragging] = useState(false);
  const [tableData, setTableData] = useState<CrunchRow[]>([]);
  const [originalData, setOriginalData] = useState<CrunchRow[]>([]);
  const [editingCell, setEditingCell] = useState<{ row: number; col: string } | null>(null);
  const [editValue, setEditValue] = useState<string>("");
  const [showReloadDialog, setShowReloadDialog] = useState(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const hasEdits = () => {
    return JSON.stringify(tableData) !== JSON.stringify(originalData);
  };

  const filteredData = tableData.filter(row => 
    row.reference.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
      processFile(droppedFile);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile && selectedFile.name.endsWith(".csv")) {
      setFile(selectedFile);
      processFile(selectedFile);
    }
  };

  const handleRemoveFile = () => {
    if (hasEdits()) {
      setShowReloadDialog(true);
    } else {
      resetData();
    }
  };

  const resetData = () => {
    setFile(null);
    setTableData([]);
    setOriginalData([]);
    setSearchQuery("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    setShowReloadDialog(false);
  };

  const handleReload = () => {
    if (hasEdits()) {
      setShowReloadDialog(true);
    } else if (file) {
      processFile(file);
    }
  };

  const cleanReference = (reference: string): string => {
    return reference.replace(/\s*-\s*Card Ending:.*$/, "").trim();
  };

  const processCapitalOnTap = (csvText: string): CrunchRow[] => {
    const lines = csvText.split("\n");
    const rows: CrunchRow[] = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      const columns = line.split(",");
      
      if (columns.length < 4) continue;

      const authorisationDate = columns[1]?.trim() || "";
      const description = columns[2]?.trim() || "";
      const amountStr = columns[3]?.trim() || "";

      if (authorisationDate && description && amountStr) {
        const amount = parseFloat(amountStr);
        
        const row: CrunchRow = {
          date: authorisationDate,
          reference: cleanReference(description),
          paidIn: amount < 0 ? Math.abs(amount).toFixed(2) : "",
          paidOut: amount > 0 ? amount.toFixed(2) : ""
        };
        
        rows.push(row);
      }
    }

    return rows;
  };

  const sortByDate = (data: CrunchRow[]): CrunchRow[] => {
    return [...data].sort((a, b) => {
      const parseDate = (dateStr: string): Date => {
        const [day, month, year] = dateStr.split("/").map(Number);
        return new Date(year, month - 1, day);
      };
      
      const dateA = parseDate(a.date);
      const dateB = parseDate(b.date);
      
      return dateA.getTime() - dateB.getTime();
    });
  };

  const processFile = async (uploadedFile: File) => {
    try {
      const text = await uploadedFile.text();
      const processedData = processCapitalOnTap(text);
      const sortedData = sortByDate(processedData);
      setTableData(sortedData);
      setOriginalData(JSON.parse(JSON.stringify(sortedData)));
      setSearchQuery("");
    } catch (error) {
      console.error("Error processing file:", error);
    }
  };

  const validateAmount = (value: string): boolean => {
    if (!value || value === "") return true;
    const num = parseFloat(value);
    return !isNaN(num) && num >= 0.01;
  };

  const startEditing = (rowIndex: number, column: keyof CrunchRow) => {
    const row = filteredData[rowIndex];
    const actualRowIndex = tableData.indexOf(row);
    setEditingCell({ row: actualRowIndex, col: column });
    setEditValue(tableData[actualRowIndex][column]);
  };

  const saveEdit = () => {
    if (editingCell) {
      const { row, col } = editingCell;
      handleCellEdit(row, col as keyof CrunchRow, editValue);
    }
    setEditingCell(null);
    setEditValue("");
  };

  const cancelEdit = () => {
    setEditingCell(null);
    setEditValue("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      saveEdit();
    } else if (e.key === "Escape") {
      e.preventDefault();
      cancelEdit();
    }
  };

  const handleCellEdit = (rowIndex: number, column: keyof CrunchRow, value: string) => {
    if (column === "paidIn" || column === "paidOut") {
      if (!validateAmount(value)) return;
      
      const newData = [...tableData];
      newData[rowIndex][column] = value;
      
      if (value && parseFloat(value) >= 0.01) {
        const otherColumn = column === "paidIn" ? "paidOut" : "paidIn";
        newData[rowIndex][otherColumn] = "";
      }
      
      setTableData(newData);
    } else {
      const newData = [...tableData];
      newData[rowIndex][column] = value;
      
      if (column === "date") {
        const sortedData = sortByDate(newData);
        setTableData(sortedData);
      } else {
        setTableData(newData);
      }
    }
  };

  const getSourceName = (): string => {
    switch (source) {
      case "capital-on-tap":
        return "CapitalOnTap";
      default:
        return "export";
    }
  };

  const getCurrentDateTime = (): string => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const hours = String(now.getHours()).padStart(2, "0");
    const minutes = String(now.getMinutes()).padStart(2, "0");
    const seconds = String(now.getSeconds()).padStart(2, "0");
    return `${year}${month}${day}-${hours}${minutes}${seconds}`;
  };

  const handleExport = () => {
    if (tableData.length === 0) return;

    const csvContent = [
      ["Date", "Reference/Description", "Paid In", "Paid Out"].join(","),
      ...tableData.map(row => {
        const escapedReference = row.reference.includes(",") 
          ? `"${row.reference}"` 
          : row.reference;
        return [row.date, escapedReference, row.paidIn, row.paidOut].join(",");
      })
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${getSourceName()}-${getCurrentDateTime()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDeleteRow = (rowIndex: number) => {
    const row = filteredData[rowIndex];
    const actualRowIndex = tableData.indexOf(row);
    const newData = tableData.filter((_, index) => index !== actualRowIndex);
    setTableData(newData);
  };

  const parseDateToInput = (dateStr: string): string => {
    const parts = dateStr.split("/");
    if (parts.length === 3) {
      const [day, month, year] = parts;
      return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
    }
    return "";
  };

  const formatDateFromInput = (dateStr: string): string => {
    const parts = dateStr.split("-");
    if (parts.length === 3) {
      const [year, month, day] = parts;
      return `${day}/${month}/${year}`;
    }
    return dateStr;
  };

  return (
    <>
      <Card className="w-full max-w-6xl p-8 shadow-elevated">
        <form onSubmit={(e) => e.preventDefault()} className="space-y-8">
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
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={handleReload}
                      className="text-muted-foreground hover:text-foreground"
                      title="Reload file"
                    >
                      <RotateCcw className="h-5 w-5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={handleRemoveFile}
                      className="text-muted-foreground hover:text-foreground"
                      title="Remove file"
                    >
                      <X className="h-5 w-5" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {tableData.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-semibold">
                  Preview & Edit Data ({tableData.length})
                </Label>
                <div className="relative w-64">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder="Search references..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 pr-9 text-sm"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
              
              <div className="max-h-96 overflow-auto rounded-lg border border-border">
                <Table>
                  <TableHeader className="sticky top-0 z-10 bg-muted/50 backdrop-blur">
                    <TableRow>
                      <TableHead className="w-12 text-left font-semibold">#</TableHead>
                      <TableHead className="w-32 font-semibold">Date</TableHead>
                      <TableHead className="font-semibold">Reference/Description</TableHead>
                      <TableHead className="font-semibold text-right">Paid In</TableHead>
                      <TableHead className="font-semibold text-right">Paid Out</TableHead>
                      <TableHead className="w-12"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredData.map((row, displayIndex) => {
                      const actualRowIndex = tableData.indexOf(row);
                      return (
                        <TableRow key={actualRowIndex} className="group hover:bg-muted/30">
                          <TableCell className="w-12 text-left text-xs text-muted-foreground">
                            {actualRowIndex + 1}
                          </TableCell>
                          <TableCell 
                            className="w-32 cursor-pointer font-mono text-sm"
                            onClick={() => startEditing(displayIndex, "date")}
                          >
                            {editingCell?.row === actualRowIndex && editingCell?.col === "date" ? (
                              <Input
                                type="date"
                                value={parseDateToInput(editValue)}
                                onChange={(e) => setEditValue(formatDateFromInput(e.target.value))}
                                onBlur={saveEdit}
                                onKeyDown={handleKeyDown}
                                autoFocus
                                className="h-8 text-sm"
                              />
                            ) : (
                              row.date
                            )}
                          </TableCell>
                          <TableCell 
                            className="cursor-pointer text-sm"
                            onClick={() => startEditing(displayIndex, "reference")}
                          >
                            {editingCell?.row === actualRowIndex && editingCell?.col === "reference" ? (
                              <Input
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                onBlur={saveEdit}
                                onKeyDown={handleKeyDown}
                                autoFocus
                                className="h-8 text-sm"
                              />
                            ) : (
                              row.reference
                            )}
                          </TableCell>
                          <TableCell 
                            className="cursor-pointer text-right font-mono text-sm"
                            onClick={() => startEditing(displayIndex, "paidIn")}
                          >
                            {editingCell?.row === actualRowIndex && editingCell?.col === "paidIn" ? (
                              <Input
                                type="number"
                                step="0.01"
                                min="0.01"
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                onBlur={saveEdit}
                                onKeyDown={handleKeyDown}
                                autoFocus
                                className="h-8 text-right text-sm"
                              />
                            ) : (
                              row.paidIn && <span className="text-green-600 dark:text-green-400">{row.paidIn}</span>
                            )}
                          </TableCell>
                          <TableCell 
                            className="cursor-pointer text-right font-mono text-sm"
                            onClick={() => startEditing(displayIndex, "paidOut")}
                          >
                            {editingCell?.row === actualRowIndex && editingCell?.col === "paidOut" ? (
                              <Input
                                type="number"
                                step="0.01"
                                min="0.01"
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                onBlur={saveEdit}
                                onKeyDown={handleKeyDown}
                                autoFocus
                                className="h-8 text-right text-sm"
                              />
                            ) : (
                              row.paidOut && <span className="text-red-600 dark:text-red-400">{row.paidOut}</span>
                            )}
                          </TableCell>
                          <TableCell className="w-12">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDeleteRow(displayIndex)}
                              className="h-8 w-8 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
                              title="Delete row"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              <Button
                type="button"
                onClick={handleExport}
                className="w-full font-semibold"
                size="lg"
              >
                <Download className="mr-2 h-5 w-5" />
                Export {tableData.length} {tableData.length === 1 ? "Row" : "Rows"}
              </Button>
            </div>
          )}
        </form>
      </Card>

      <AlertDialog open={showReloadDialog} onOpenChange={setShowReloadDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard changes?</AlertDialogTitle>
            <AlertDialogDescription>
              You have unsaved edits. Reloading or removing the file will discard all changes.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => file ? processFile(file) : resetData()}>
              Continue
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}