import React, { useState, useEffect } from "react";
import { Dialog, DialogHeader, DialogTitle, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import { AlertTriangle, Package, Calendar, User, Minus, Plus } from "lucide-react";
import { format } from "date-fns";
import { fetchAvailableBatches } from "@inventory/api/labActiveStockApi";

interface QuickConsumeDialogProps {
  open: boolean;
  onClose: () => void;

  onSubmit: (data: { batchId: string;  itemId: string; quantity: number; unit: string; reason: string }) => void;
}

export function QuickConsumeDialog({ open, onClose, onSubmit }: QuickConsumeDialogProps) {
  const { toast } = useToast();
  const [batchId, setBatchId] = useState("");
  const [batches, setBatches] = useState([]);
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const selectedBatch = (batches || []).find(b => b.id === batchId);
  const isKit = selectedBatch?.type?.toLowerCase() === "kit";


  // Dialog open hone pe, API se data lao
  useEffect(() => {
    if (open) {
      setBatchId("");
      setQuantity("");
      setReason("");
      setLoading(true);
      fetchAvailableBatches()
        .then(items => {
          const flatBatches = items.flatMap(item =>
            (item.batches || []).map(batch => ({
              id: batch.issuanceId,
              batchId: batch.batchId,
              itemName: item.name,
              batchNumber: batch.batchNo,
              itemId: item.itemId,
              available: batch.available,
              unit: batch.unit,
              expiryDate: batch.expiry,
              size: batch.size,
              color: item.color,
              type: item.type,

            }))
          );
          setBatches(flatBatches);
          console.log(flatBatches);
        })
        .finally(() => setLoading(false));
    } else {
      setBatches([]);
    }
  }, [open]);
  

  const handleQuantityChange = (value: string) => {
    const num = parseInt(value);
    if (isNaN(num) || num < 0) {
      setQuantity("");
      return;
    }
    if (selectedBatch && num > selectedBatch.available) {
      setQuantity(selectedBatch.available.toString());
      return;
    }
    setQuantity(value);
  };

  const adjustQuantity = (adjustment: number) => {
    const current = parseInt(quantity) || 0;
    const newValue = Math.max(0, current + adjustment);
    if (selectedBatch && newValue > selectedBatch.available) return;
    setQuantity(newValue.toString());
  };

  const isExpiringSoon = (date?: string) => {
    if (!date) return false;
    const expiry = new Date(date);
    const now = new Date();
    const days = (expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
    return days <= 30 && days >= 0;
  };

  const isExpired = (date?: string) => {
    if (!date) return false;
    return new Date(date) < new Date();
  };

  function handleSubmit() {
    if (!batchId || !quantity || Number(quantity) <= 0) {
      toast({
        title: "Missing Information",
        description: "Please select a batch and enter quantity",
        variant: "destructive"
      });
      return;
    }

    if (selectedBatch && Number(quantity) > selectedBatch.available) {
      toast({
        title: "Insufficient Stock",
        description: `Only ${selectedBatch.available} ${selectedBatch.unit} available`,
        variant: "destructive"
      });
      return;
    }

    onSubmit({ batchId, itemId: selectedBatch.itemId, issuanceId: selectedBatch.id, quantity: Number(quantity),
      unit: isKit ? "test" : selectedBatch.unit, reason });
      console.log({ batchId, itemId: selectedBatch.itemId, quantity: Number(quantity), unit: isKit ? "test" : selectedBatch.unit, reason });
 
    onClose();
  }

  const quickReasons = [
    "Patient treatment",
    "Lab testing",
    "Quality control",
    "Damaged/Expired",
    "Training/Demo",
    "Internal use"
  ];

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Package className="h-5 w-5 text-primary" />
            </div>
            <div>
              <DialogTitle className="text-lg">Quick Consume Stock</DialogTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Issue items from your active inventory
              </p>
            </div>
          </div>
        </DialogHeader>
        {loading ? (
          <div className="p-8 text-center text-muted-foreground">
            Loading batches...
          </div>
        ) : (

          <div className="space-y-6">
            {/* Batch Selection */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Select Batch</label>

              <Select value={batchId} onValueChange={setBatchId}>

                <SelectTrigger className="h-auto min-h-[44px]">
                  <SelectValue placeholder="Choose a batch to consume from" />
                </SelectTrigger>
                <SelectContent className="max-h-60">
                  <Input
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    placeholder="Search by item or batch..."
                    className="mb-2"
                  />
                  {batches
                  .filter(batch =>
                  batch.itemName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  batch.batchNumber.toLowerCase().includes(searchTerm.toLowerCase())
                  )
                  .map(batch => (
                  <SelectItem key={batch.id} value={batch.id} className="p-3">
                    <div className="flex items-center justify-between w-full">
                      <div className="flex items-center gap-2">
                        {batch.color && (
                          <div
                            className="w-3 h-3 rounded-full border"
                            style={{ backgroundColor: batch.color }}
                          />
                        )}
                        <div>
                          <div className="font-medium">{batch.itemName}</div>
                          <div className="text-xs text-muted-foreground font-mono">
                            {batch.batchNumber}
                            {batch.size && ` • ${batch.size}`}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold text-sm">
                          {batch.available} {batch.unit}
                        </div>
                        {batch.expiryDate && (
                          <div className={`text-xs ${isExpired(batch.expiryDate) ? 'text-destructive' :
                            isExpiringSoon(batch.expiryDate) ? 'text-orange-600' : 'text-muted-foreground'
                            }`}>
                            {format(new Date(batch.expiryDate), 'MMM dd, yyyy')}
                          </div>
                        )}
                      </div>
                    </div>
                  </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Selected Batch Info */}
            {selectedBatch && (
              <Card className="border-l-4 border-l-primary bg-primary/5">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {selectedBatch.color && (
                        <div
                          className="w-4 h-4 rounded-full border-2"
                          style={{ backgroundColor: selectedBatch.color }}
                        />
                      )}
                      <div>
                        <h4 className="font-semibold">{selectedBatch.itemName}</h4>
                        <p className="text-sm text-muted-foreground font-mono">
                          Batch: {selectedBatch.batchNumber}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-primary">
                        {selectedBatch.available} {selectedBatch.unit}
                      </div>
                      <p className="text-xs text-muted-foreground">Available</p>
                    </div>
                  </div>

                  {selectedBatch.expiryDate && (
                    <div className="flex items-center gap-2 mt-3 pt-3 border-t">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">Expires: </span>
                      <Badge
                        variant={
                          isExpired(selectedBatch.expiryDate) ? "destructive" :
                            isExpiringSoon(selectedBatch.expiryDate) ? "secondary" : "outline"
                        }
                        className={
                          isExpired(selectedBatch.expiryDate) ? "" :
                            isExpiringSoon(selectedBatch.expiryDate) ? "bg-orange-100 text-orange-800" : ""
                        }
                      >
                        {format(new Date(selectedBatch.expiryDate), 'MMM dd, yyyy')}
                        {isExpired(selectedBatch.expiryDate) && " (Expired)"}
                        {isExpiringSoon(selectedBatch.expiryDate) && !isExpired(selectedBatch.expiryDate) && " (Soon)"}
                      </Badge>
                    </div>
                  )}

                  {selectedBatch.expiryDate && isExpired(selectedBatch.expiryDate) && (
                    <div className="flex items-center gap-2 mt-2 p-2 bg-destructive/10 border border-destructive/20 rounded">
                      <AlertTriangle className="h-4 w-4 text-destructive" />
                      <span className="text-sm text-destructive font-medium">
                        This batch has expired. Please verify before consuming.
                      </span>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Quantity Input */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Quantity to Consume</label>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => adjustQuantity(-1)}
                  disabled={!selectedBatch || parseInt(quantity) <= 1}
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <Input
                  type="number"
                  min={1}
                  max={selectedBatch?.available || 9999}
                  value={quantity}
                  onChange={e => handleQuantityChange(e.target.value)}
                  placeholder="Enter quantity"
                  className="text-center font-semibold"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => adjustQuantity(1)}
                  disabled={!selectedBatch || parseInt(quantity) >= selectedBatch.available}
                >
                  <Plus className="h-4 w-4" />
                </Button>
                {selectedBatch && (
                  <div className="text-sm text-muted-foreground whitespace-nowrap">
                    of {selectedBatch.available} {selectedBatch.unit}
                  </div>
                )}
              </div>
            </div>

            {/* Quick Reason Buttons */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Reason (Optional)</label>
              <div className="flex flex-wrap gap-2 mb-2">
                {quickReasons.map(quickReason => (
                  <Button
                    key={quickReason}
                    type="button"
                    variant={reason === quickReason ? "default" : "outline"}
                    size="sm"
                    onClick={() => setReason(reason === quickReason ? "" : quickReason)}
                    className="text-xs"
                  >
                    {quickReason}
                  </Button>
                ))}
              </div>
              <Textarea
                value={reason}
                onChange={e => setReason(e.target.value)}
                placeholder="Or enter custom reason..."
                rows={2}
                className="text-sm"
              />
            </div>
          </div>
        )}

        < DialogFooter className="mt-6 pt-4 border-t">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!batchId || !quantity || Number(quantity) <= 0}
            className="gap-2"
          >
            <User className="h-4 w-4" />
            Consume {quantity && `(${quantity})`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog >
  );
}