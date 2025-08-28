// utils/groupBatchesByItem.ts

/** Helper: Always stringify ObjectIds for safe comparison */
function toStr(id: any) {
  if (!id) return "";
  if (typeof id === "string") return id;
  if (id.$oid) return id.$oid;
  if (id.toString) return id.toString();
  return String(id);
}

/** Main grouping logic */
export function groupBatchesByItem(batches = [], items = []) {
  const itemMap = {};
  items.forEach(item => {
    const key = (item._id || item.itemId || item.id)?.toString();
    if (key) itemMap[key] = item;
  });

  const groupMap = {};

  batches.forEach(batch => {
    let batchItemId = batch.itemId;
    // Handle object type itemId (Mongoose populate)
    if (typeof batchItemId === "object" && batchItemId !== null) {
      batchItemId = batchItemId._id || batchItemId.itemId || batchItemId.id;
    }
    batchItemId = (batchItemId || "").toString();

    const item = itemMap[batchItemId];


    if (!item) return; // Skip if no item found

    if (!groupMap[batchItemId]) {
      groupMap[batchItemId] = {
        itemId: batchItemId,
        name: item.name,
        color: item.color,
        type: item.type,
        category: item.category,
        batches: [],
        totalQuantity: 0,
        lowStockThreshold: item.lowStockThreshold ?? 5,
      };
    }
    groupMap[batchItemId].batches.push({
      id: batch._id?.toString?.() || batch.id,
      batchNumber: batch.batchNumber,
      quantity: batch.quantity,
      unit: batch.unit,
      size: batch.size,
      expiryDate: batch.expiryDate,
      receivedDate: batch.receivedDate,
      supplierName: batch.supplierName,
      entryMode: batch.entryMode,
      numberOfBoxes: batch.numberOfBoxes,
      unitsPerBox: batch.unitsPerBox,
      lowStockThreshold: item.lowStockThreshold ?? 5,
    });
    groupMap[batchItemId].totalQuantity += batch.quantity || 0;
  });

  return Object.values(groupMap).sort((a, b) => a.name.localeCompare(b.name));
}
