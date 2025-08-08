import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { InventoryItemSelector } from "@sample-collection/components/InventoryItemSelector";
import { fetchGroupedAvailableStock } from "@sample-collection/api/sampleCollectionApi";
import { fetchTestPerformItems, consumeForTestPerform } from "@labs/api/stockConsumptionsAPI";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/components/ui/use-toast";

export function TestPerformDialog({ open, onClose, test }) {
  const [isSelectorOpen, setIsSelectorOpen] = useState(false);
  const [regents, setRegents] = useState([]);
  const [inventoryStocks, setInventoryStocks] = useState([]);
  const { token } = useAuth();
  const { toast } = useToast();

  // Fetch inventory stocks when dialog opens
  useEffect(() => {
    if (open) {
      fetchGroupedAvailableStock(token)
        .then(data => setInventoryStocks(data))
        .catch(() => toast({ title: "Failed to fetch inventory", variant: "destructive" }));
    }
  }, [open, token, toast]);

  // Fetch and prefill required regents for this test
 useEffect(() => {
   if (open && test?.testId) {
     fetchTestPerformItems([test.testId], token)
       .then(data => {
         // Group by itemId
         const grouped = {};
         data.forEach(item => {
           if (!grouped[item.itemId]) {
             grouped[item.itemId] = {
               inventoryId: item.itemId,
               name: item.name,
               unit: item.unit,
               required: item.required,
               batches: [],
               batchId: item.batchId, // will override to first batch below
               quantity: item.required || 1,
             };
           }
           grouped[item.itemId].batches.push({
             batchId: item.batchId,
             batchNo: item.batchNo,
             available: item.available,
             size: item.size,
             expiry: item.expiry,
             unit: item.unit,
           });
         });

         // Set first batchId as default selected
         Object.values(grouped).forEach(r => {
           if (!r.batchId && r.batches.length > 0) {
             r.batchId = r.batches[0].batchId;
             r.batchNo = r.batches[0].batchNo;
           }
         });

         setRegents(Object.values(grouped));
       })
       .catch(() => toast({ title: "Failed to fetch required items", variant: "destructive" }));
   }
 }, [open, test?.testId, token, toast]);


  const allowedTypes = ['Reagent/Kit', 'Reagent', 'Kit'];
  const allowedTypesLower = allowedTypes.map(t => t.toLowerCase());

  const reagentStocks = inventoryStocks.filter(
    stock =>
      stock.type &&
      allowedTypesLower.includes(stock.type.toLowerCase()) &&
      stock.batches?.some(b => b.available > 0) &&
      !stock.deleted
  );


  // Add new item (from inventory selector)
  const handleAddItem = (item, quantity, batch) => {
    setRegents(prev => {
      const idx = prev.findIndex(r => r.inventoryId === item.itemId);
      if (idx !== -1) {
        // Already added, update its batches array (add new batch if not exists)
        const regent = prev[idx];
        const existingBatch = regent.batches?.find(b => b.batchId === batch.batchId);
        const newBatches = existingBatch
          ? regent.batches
          : [...(regent.batches || []), batch];
        return prev.map((r, i) =>
          i === idx
            ? {
                ...r,
                batches: newBatches,
                batchId: batch.batchId, // switch to selected batch
                batchNo: batch && batch.batchNo ? String(batch.batchNo) : "-",
                quantity // or keep previous?
              }
            : r
        );
      } else {
        // New reagent entry
        return [
          ...prev,
          {
            inventoryId: item.itemId,
            name: item.name,
            unit: item.unit,
            batches: [batch],
            batchId: batch.batchId,
            batchNo: batch?.batchNo ? String(batch.batchNo) : undefined,
            quantity
          }
        ];
      }
    });
  };



  // Edit regent quantity
  const handleEditQuantity = (idx, val) => {
    setRegents(prev =>
      prev.map((r, i) => (i === idx ? { ...r, quantity: Number(val) } : r))
    );
  };

  // Remove regent
  const handleRemoveRegent = idx => {
    setRegents(prev => prev.filter((_, i) => i !== idx));
  };

  // Batch selection handler
  const handleBatchChange = (idx, batchId) => {
    setRegents(prev => prev.map((r, i) => {
      if (i !== idx) return r;
      const batch = (r.batches || []).find(b => b.batchId === batchId);
      return {
        ...r,
        batchId: batch?.batchId,
        batchNo: batch?.batchNo ? String(batch.batchNo) : undefined,
        unit: batch?.unit || r.unit,
        // Optionally show available/expiry as needed
      };
    }));
  };

  const canSave = regents.length > 0 && regents.every(r => !!r.batchId && r.quantity > 0);

  const handleSave = async () => {
    try {
      const payload = {

        consumptions: regents.map(r => ({
          itemId: r.inventoryId,
          batchId: r.batchId,
          quantity: r.quantity,
          unit: r.unit,
          phase: "test-perform",
          testId: test.testId,
          batchNo: r.batchNo || "",
          patientTestId: test._id,
        }))
      };
        console.log("Payload", payload);
        console.log("Each batchNo:", payload.consumptions.map(c => [c.batchNo, typeof c.batchNo]));

      await consumeForTestPerform(payload, token);
      toast({ title: "Stock Consumed & Test In-Process", variant: "success" });
      onClose();
    } catch (e) {
      toast({ title: "Failed to start test", description: e.message, variant: "destructive" });
    }
  };
  useEffect(() => {
    if (!open) {
      setIsSelectorOpen(false);
      setRegents([]);
      setInventoryStocks([]);
    }
  }, [open]);
  ;

console.log("reagentStocks", reagentStocks); // isme kuch hai ya empty?
console.log("inventoryStocks", inventoryStocks); // source me data hai?


  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg rounded-2xl p-6">
        <DialogHeader>
          <DialogTitle className="text-xl mb-2">Start Test</DialogTitle>
        </DialogHeader>

        <div className="mb-3">
          <span className="text-sm text-muted-foreground">Test Name:</span>
          <div className="font-bold text-lg">{test?.name}</div>
        </div>
        <div className="mb-2 flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Sample Number:</span>
          <Badge className="font-mono text-base px-3 py-1">{test?.sampleNumber || "-"}</Badge>
        </div>
        <div className="mb-3">
          <span className="text-sm text-muted-foreground">Sample Collected Time:</span>
          <span className="font-mono ml-2">
            {test?.collectedAt
              ? new Date(test.collectedAt).toLocaleString()
              : test?.collectionTime
                ? new Date(test.collectionTime).toLocaleString()
                : test?.sampleCollection?.collectionTime
                  ? new Date(test.sampleCollection.collectionTime).toLocaleString()
                  : "-"}
          </span>
        </div>

        <div className="mb-2">
          <div className="flex justify-between items-center mb-1">
            <span className="text-sm text-muted-foreground">Reagent(s) Used:</span>
            <Button
              variant="default"
              size="sm"
              onClick={() => setIsSelectorOpen(true)}
              className="ml-auto"
            >
              + Add Item
            </Button>
          </div>
          {regents.length === 0 ? (
            <div className="text-muted-foreground text-xs mt-2">No items selected</div>
          ) : (
            <ul className="space-y-2 mt-2">
              {regents.map((r, idx) => (
                <li
                  key={idx}
                  className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 shadow-sm"
                >
                  <Badge className="text-xs px-2 py-1">{r.name}</Badge>
                  {/* Batch Dropdown */}
                  {r.batches && r.batches.length > 1 ? (
                    <Select
                      value={r.batchId}
                      onValueChange={val => handleBatchChange(idx, val)}
                    >
                      <SelectTrigger className="w-28">
                        <SelectValue placeholder="Batch" />
                      </SelectTrigger>
                      <SelectContent>
                        {r.batches.map(b => {
                          console.log("Batch for dropdown:", b);
                          return (
                            <SelectItem value={b.batchId} key={b.batchId}>
                              {b.batchNo} {b.size ? `(${b.size})` : `(${b.unit})`}
                              {b.expiry ? ` - Exp: ${b.expiry.slice(0, 10)}` : ""}
                            </SelectItem>
                          );
                        })}

                      </SelectContent>
                    </Select>
                  ) : (
                    <span className="text-xs font-mono bg-blue-50 rounded px-2">
                      {r.batchNo}
                    </span>
                  )}
                  <Input
                    className="w-16"
                    type="number"
                    min={1}
                    value={r.quantity}
                    onChange={e => handleEditQuantity(idx, e.target.value)}
                  />
                  <span className="text-muted-foreground text-xs">{r.unit}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleRemoveRegent(idx)}
                    className="ml-1"
                  >
                    <span className="sr-only">Remove</span>✕
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Inventory Selector Dialog */}
        <InventoryItemSelector
          isOpen={isSelectorOpen}
          onClose={() => setIsSelectorOpen(false)}
          onSelectItem={handleAddItem}
          items={reagentStocks}
          usedItems={regents.map(r => ({
            inventoryId: r.inventoryId,
            batchId: r.batchId,
          }))}
           allowedTypes={['Reagent/Kit', 'Reagent', 'Kit']}
        />

        {/* Save Button */}
        <div className="flex justify-end gap-2 mt-6">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave} disabled={!canSave}>
            Save & Start
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
