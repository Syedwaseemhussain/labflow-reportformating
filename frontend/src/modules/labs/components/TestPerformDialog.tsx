import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { InventoryItemSelector } from "@sample-collection/components/InventoryItemSelector";
import { fetchGroupedAvailableStock } from "@sample-collection/api/sampleCollectionApi";
import { fetchTestPerformItems, consumeForTestPerform  } from "@labs/api/stockConsumptionsAPI";



import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/components/ui/use-toast";

export function TestPerformDialog({ open, onClose, test }) {
  const [isSelectorOpen, setIsSelectorOpen] = useState(false);
  const [regents, setRegents] = useState([]);
  const [inventoryStocks, setInventoryStocks] = useState([]);
  const { token } = useAuth();
  const { toast } = useToast();

   // 1. Fetch inventory stocks when dialog opens
    useEffect(() => {
      if (open) {
        fetchGroupedAvailableStock(token)
          .then(data => {
                  setInventoryStocks(data);
                  console.log("Fetched inventory stocks:", data);
          })
          .catch(() => {
            toast({ title: "Failed to fetch inventory", variant: "destructive" });
          });
      }
    }, [open, token, toast]);



    // 2. Fetch and prefill required regents for this test
    useEffect(() => {
      if (open && test?.testId) {
        fetchTestPerformItems([test.testId], token)
          .then(data => {
            setRegents(
              data.map(item => ({
                inventoryId: item.itemId,
                name: item.name,
                unit: item.unit,
                required: item.required,
                batches: [{
                  batchId: item.batchId,
                  batchNo: item.batchNo,
                  available: item.available,
                  expiry: item.expiry,
                  unit: item.unit,
                }],
                batchId: item.batchId,
                batchNo: item.batchNo,
                quantity: item.required || 1,
              }))
            );
            setInventoryStocks(data); // (optionally for selector UI)
            console.log("Fetched test-perform inventory:", data);
          })
          .catch(() => {
            toast({ title: "Failed to fetch required items", variant: "destructive" });
          });
      }
    }, [open, test?.testId, token]);


    const reagentStocks = inventoryStocks.filter(
        stock => stock.type === "Reagent/Kit" && stock.quantity > 0 && !stock.deleted
      );



  // Add new item (from inventory selector)
  const handleAddItem = (item, quantity, batch) => {
    setRegents(prev => [
      ...prev,
      {
        itemId: item.itemId,
        name: item.name,
        batchId: batch.batchId,
        batchNo: batch.batchNo,
        quantity,
        unit: item.unit,
      },
    ]);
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

  const handleSave = async () => {
    try {
      const payload = {
        consumptions: regents.map(r => ({
          itemId: r.inventoryId || r.itemId,
          batchId: r.batchId,
          quantity: r.quantity,
          unit: r.unit,
          phase: "test-perform",
          testId: test.testId,
          //patientId: test.patientId, // must be available in test object
          batchNo: r.batchNo,
        }))
      };
      await consumeForTestPerform(payload, token);
      toast({ title: "Stock Consumed & Test In-Process", variant: "success" });
      onClose();
    } catch (e) {
      toast({ title: "Failed to start test", description: e.message, variant: "destructive" });
    }
  };


  // Debug logs (remove in prod)
   console.log("test.regents", test?.regents)
   console.log("inventoryStocks", inventoryStocks)
  // console.log("reagentStocks", reagentStocks)

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Start Test</DialogTitle>
        </DialogHeader>

        {/* Test Name */}
        <div className="mb-2">
          <span className="text-sm text-muted-foreground">Test Name:</span>
          <div className="font-bold text-lg">{test?.name}</div>
        </div>

        {/* Sample Number */}
        <div className="mb-2">
          <span className="text-sm text-muted-foreground">Sample Number:</span>
          <Badge className="font-mono text-base">{test?.sampleNumber || "-"}</Badge>
        </div>

        {/* Sample Collected Time */}
        <div className="mb-2">
          <span className="text-sm text-muted-foreground">Sample Collected Time:</span>
          <span className="font-mono ml-2">
            {
              test?.collectedAt
                ? new Date(test.collectedAt).toLocaleString()
                : test?.collectionTime
                  ? new Date(test.collectionTime).toLocaleString()
                  : test?.sampleCollection?.collectionTime
                    ? new Date(test.sampleCollection.collectionTime).toLocaleString()
                    : "-"
            }


          </span>
        </div>

        {/* Regent(s) List with Edit */}
        <div className="mb-2">
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Reagent(s) Used:</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsSelectorOpen(true)}
            >
              Add Item
            </Button>
          </div>
          {regents.length === 0 ? (
            <div className="text-muted-foreground text-xs mt-2">No items selected</div>
          ) : (
            <ul className="space-y-2 mt-2">
              {regents.map((r, idx) => (
                <li key={idx} className="flex items-center gap-3">
                  <Badge>{r.name}</Badge>
                  <span className="font-mono">{r.batchNo}</span>
                  <Input
                    className="w-20"
                    type="number"
                    min={1}
                    value={r.quantity}
                    onChange={e => handleEditQuantity(idx, e.target.value)}
                  />
                  <span className="text-muted-foreground text-xs">{r.unit}</span>
                  <Button variant="ghost" size="xs" onClick={() => handleRemoveRegent(idx)}>
                    Remove
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Inventory Selector */}
        <InventoryItemSelector
          isOpen={isSelectorOpen}
          onClose={() => setIsSelectorOpen(false)}
          onSelectItem={handleAddItem}
          items={reagentStocks}
          usedItems={regents.map(r => ({
            inventoryId: r.itemId,
            batchId: r.batchId,
          }))}
        />

        {/* Save Button */}
        <div className="flex justify-end gap-2 mt-6">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave}  disabled={regents.length === 0} >Save & Start</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
