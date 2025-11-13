import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { InventoryItemSelector } from "@sample-collection/components/InventoryItemSelector";
import { fetchGroupedAvailableStock } from "@sample-collection/api/sampleCollectionApi";
import { fetchTestPerformItems, consumeForTestPerform } from "@labs/api/stockConsumptionsAPI";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/components/ui/use-toast";
import { useLabFormat } from "@/hooks/useLabFormat";
import { apiClient } from "@/lib/api";

interface Batch {
  batchId: string;
  batchNo?: string;
  available: number;
  unit?: string;
  issuanceId?: string | null;
  expiry?: string;
}


export function TestPerformDialog({ open, onClose, test, onTestStarted }) {
  const [isLoading, setIsLoading] = useState(false);
  const [isSelectorOpen, setIsSelectorOpen] = useState(false);
  const [regents, setRegents] = useState([]);
  const [inventoryStocks, setInventoryStocks] = useState([]);
  const { getFullCollectionDateTime, inventoryEnabled } = useLabFormat();
  const { token } = useAuth();
  const { toast } = useToast();

  // Fetch inventory stocks when dialog opens
  useEffect(() => {
    if (open && inventoryEnabled) {
      fetchGroupedAvailableStock(token)
        .then(data => {
          setInventoryStocks(data);
        })
        .catch((error) => {
          toast({ title: "Failed to fetch inventory", variant: "destructive" });
        });
    }
  }, [open, token, toast, inventoryEnabled]);

  // Fetch and prefill required regents for this test
  useEffect(() => {
    if (open && test?.testId && inventoryEnabled) {
      fetchTestPerformItems([test.testId], token)
        .then(data => {
          // Group by itemId
          const grouped = {};
          data.forEach((item) => {
            if (!grouped[item.itemId]) {
              grouped[item.itemId] = {
                inventoryId: item.itemId,
                name: item.name,
                unit: item.unit,
                required: item.required,
                batches: [],
                batchId: undefined,
                batchNo: undefined,
                issuanceId: undefined,
                quantity: item.required || 1,
                type: item.type,
              };
            }

            const batch = {
              batchId: item.batchId,
              batchNo: item.batchNo,
              available: item.available,
              size: item.size,
              expiry: item.expiry,
              unit: item.unit,
              issuanceId: item.issuanceId,
            };

            grouped[item.itemId].batches.push(batch);
          });

          // Set first batchId **and** issuanceId as default selected for each regent
          Object.values(grouped).forEach((r: any) => {
            if (r.batches.length > 0) {
              const firstBatch = r.batches[0];
              r.batchId = firstBatch.batchId;
              r.batchNo = firstBatch.batchNo;
              r.issuanceId = firstBatch.issuanceId ?? "";
              r.quantity = Math.min(r.quantity, firstBatch.available);
            }
          });

          setRegents(Object.values(grouped));
        })
        .catch((error) => {
          toast({ title: "Failed to fetch required items", variant: "destructive" });
        });
    }
  }, [open, test?.testId, token, toast, inventoryEnabled]);
  const allowedTypes = ['Reagent/Kit', 'Reagent', 'Kit', 'Radiology Supply'];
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
        const existingBatch = regent.batches?.find(b => b.batchId === batch.batchId && String(b.issuanceId || "") === String(batch.issuanceId || ""));
        const newBatches = existingBatch
          ? regent.batches
          : [...(regent.batches || []), batch];
        return prev.map((r, i) =>
          i === idx
            ? {
              ...r,
              batches: newBatches,
              batchId: batch.batchId,
              batchNo: batch && batch.batchNo ? String(batch.batchNo) : "-",
              issuanceId: batch.issuanceId,
              quantity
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
            type: item.type,
            batches: [batch],
            batchId: batch.batchId,
            batchNo: batch?.batchNo ? String(batch.batchNo) : undefined,
            issuanceId: batch.issuanceId,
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

  // Batch selection handler (robust)
  const handleBatchChange = (idx, compositeKey) => {
    // compositeKey = "batchId|issuanceId"
    const [batchId, issuanceId = ""] = String(compositeKey).split("|");

    setRegents(prev => prev.map((r, i) => {
      if (i !== idx) return r;
      // Find batch by BOTH batchId and issuanceId (issuance-aware)

      const batches = r.batches || [];

      // Find batch with safe comparison
      const batch = batches.find(b =>
        String(b.batchId) === batchId &&
        String(b.issuanceId ?? "") === issuanceId &&
        b.available > 0
      ) || batches.find(b =>
        String(b.batchId) === batchId &&
        b.available > 0
      );


      if (!batch) return r; // no update if not found

      // unit normalize: "tests" -> "test"
      const nextUnit =
        (batch.unit || r.unit || "").toLowerCase() === "tests"
          ? "test"
          : batch.unit || r.unit;
      return {
        ...r,
        batchId: batch.batchId,
        batchNo: batch.batchNo ? String(batch.batchNo) : undefined,
        unit: nextUnit,
        issuanceId: batch.issuanceId || "",
        quantity: Math.min(r.quantity, batch.available)
      };
    })
    );
  };

  const canSave = !inventoryEnabled || (regents.length > 0 && regents.every(r => !!r.batchId && r.quantity > 0));

  const handleSave = async () => {
    setIsLoading(true);
    if (inventoryEnabled && (!regents.length || !regents.every(r => !!r.batchId && r.quantity > 0))) {
      toast({
        title: "Please select at least one valid stock batch before starting the test.",
        variant: "destructive",
      });
      return;
    }
    try {
      if (inventoryEnabled) {
        const payload = {
          consumptions: regents.map(r => {
            const isKit = (r.type || '').toLowerCase().includes('kit');
            // normalize 'tests' -> 'test'
            const normUnit = (r.unit || '').toLowerCase() === 'tests' ? 'test' : r.unit;
            return {
              itemId: r.inventoryId,
              batchId: r.batchId,
              issuanceId: r.issuanceId,
              unit: isKit ? 'test' : normUnit,
              quantity: Number(r.quantity),
              phase: "test-perform",
              testId: test.testId,
              batchNo: r.batchNo || "",
              patientTestId: test._id,
              //patientId: test.patientId || test.patient?._id,
            };
          })
        };
        // console.log("Payload", payload);
        //console.log("Each batchNo:", payload.consumptions.map(c => [c.batchNo, typeof c.batchNo]));

        await consumeForTestPerform(payload, token);
      } else {
        // ⚙️ Inventory disabled → manually update status to 'in-progress'
        await apiClient.patch(`/patient-test/${test._id}/status`, {
          status: "in-progress",
        });
      }
      if (onTestStarted) onTestStarted(test._id);
      toast({ title: "Stock Consumed & Test In-Process" });
      onClose();
    } catch (e) {
      toast({ title: "Failed to start test", description: e.message, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  // Reset state on dialog close
  useEffect(() => {
    if (!open) {
      setIsSelectorOpen(false);
      setRegents([]);
      setInventoryStocks([]);
    }
  }, [open]);

  // Console debugging (you can comment/remove if not needed)
  /*useEffect(() => {
    console.log("reagentStocks", reagentStocks);
    console.log("inventoryStocks", inventoryStocks);
    console.log("regents", regents);
  }, [reagentStocks, inventoryStocks, regents]);*/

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
            {test?.collectionDate && test?.collectionTime
              ? getFullCollectionDateTime(test.collectionDate, test.collectionTime).toLocaleString()
              : "-"}
          </span>
        </div>

        {inventoryEnabled && (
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
                    className="flex items-center gap-2 
                       bg-secondary 
                       border border-border 
                       rounded-xl px-3 py-2 shadow-sm"
                  >
                    <Badge className="text-xs px-2 py-1">{r.name}</Badge>

                    {/* Batch Dropdown */}
                    {r.batches && r.batches.length > 1 ? (
                      <Select
                        value={`${r.batchId}|${r.issuanceId || ''}`}
                        onValueChange={val => handleBatchChange(idx, val)}
                      >
                        <SelectTrigger className="w-28">
                          <SelectValue placeholder="Batch" />
                        </SelectTrigger>
                        <SelectContent>
                          {Array.from(new Map(
                            (r.batches || []).filter(b => b.available > 0 && (b.status === 'approved' || !b.status))
                              .map(b => [
                                `${String(b.batchId)}|${String(b.issuanceId || '')}`, b
                              ])).values()).map(b => {
                                const key = `${String(b.batchId)}|${String(b.issuanceId || '')}`;
                                return (
                                  <SelectItem value={key} key={key}>
                                    {b.batchNo} • Avail: {b.available} {b.unit} {b.expiry ? `• Exp: ${b.expiry.slice(0, 10)}` : ""}
                                    {b.issuanceId ? ` • Iss:${String(b.issuanceId).slice(-6)}` : ""}
                                  </SelectItem>
                                );
                              })}
                        </SelectContent>
                      </Select>
                    ) : (
                      <span className="text-xs font-mono bg-muted rounded px-2">
                        {r.batchNo}
                      </span>
                    )}

                    {(r.type || '').toLowerCase().includes('kit') ? (
                      <>
                        <Label className="text-xs">Tests to Use</Label>
                        <Input
                          className="w-16"
                          type="number"
                          min={1}
                          value={r.quantity}
                          onChange={e => handleEditQuantity(idx, e.target.value)}
                        />
                        <span className="text-muted-foreground text-xs">test</span>
                      </>
                    ) : (
                      <>
                        <Label className="text-xs">Quantity</Label>
                        <Input
                          className="w-16"
                          type="number"
                          min={1}
                          value={r.quantity}
                          onChange={e => handleEditQuantity(idx, e.target.value)}
                        />
                        <span className="text-muted-foreground text-xs">{r.unit}</span>
                      </>
                    )}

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
        )}



        {/* Inventory Selector Dialog */}
        {inventoryEnabled && (
          <InventoryItemSelector
            isOpen={isSelectorOpen}
            onClose={() => setIsSelectorOpen(false)}
            onSelectItem={handleAddItem}
            items={reagentStocks}
            usedItems={regents.map(r => ({
              inventoryId: r.inventoryId,
              batchId: r.batchId,
              issuanceId: r.issuanceId,
            }))}
            allowedTypes={['Reagent/Kit', 'Reagent', 'Kit', 'Radiology Supply']}
          />
        )}

        {/* Save Button */}
        <div className="flex justify-end gap-2 mt-6">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave} >
            Save & Start
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
