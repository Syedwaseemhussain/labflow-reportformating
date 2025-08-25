// src/modules/inventory/lab-active-stock/utils/stock-transformer.util.ts

import { Types } from 'mongoose';
import { BadRequestException } from '@nestjs/common';

export class StockTransformer {
  static async transformStockList(
    issuedList: any[],
    labId: string,
    issuedStockModel: any,
    getActiveStockAfterConsumption: (labId: string, filters: any) => any
  ) {
    // Extract valid item+batch pairs
    const validPairs = issuedList.reduce((acc, i) => {
      const batch = i.batchId as any;
      const item = batch?.itemId;

      if (batch?._id && item?._id) {
        acc.push({
          itemId: item._id.toString(),
          batchId: batch._id.toString()
        });
      }
      return acc;
    }, [] as { itemId: string, batchId: string }[]);

    // Get available quantities
    let availMap = new Map<string, number>();
    if (validPairs.length > 0) {
      const batchIds = validPairs.map(p => p.batchId);
      const itemIds = validPairs.map(p => p.itemId);

      const availability = await issuedStockModel.aggregate(
        getActiveStockAfterConsumption(labId, {  // ✅ 'this.' removed
          batchFilter: batchIds,
          itemFilter: itemIds
        })
      );

      availMap = new Map(
        availability.map(a => [
          `${a.itemId.toString()}_${a.batchId.toString()}_${a._id.toString()}`,
          a.available ?? 0
        ])
      );
    }

    // Transform data
    return issuedList.map(i => {
      const batch = i.batchId as any;
      const item = batch?.itemId;
      const issuedBy = i.issuedBy as any;
      const entryMode = (i as any).entryMode || "";
      const sizePerUnit = (i as any).sizePerUnit || null;

      const itemId = item?._id?.toString() || i.itemId?.toString() || "";
      const batchId = batch?._id?.toString() || i.batchId?.toString() || "";

      const available = availMap.get(`${itemId}_${batchId}_${i._id.toString()}`) ?? 0;

      return {
        id: i._id.toString(),
        itemId,
        itemName: item?.name || "",
        itemCode: item?.itemId || "",
        type: item?.type || "",
        color: item?.color || "",
        batchId,
        batchNumber: batch?.batchNumber || "",
        quantity: i.quantity,
        unit: i.unit,
        entryMode,
        sizePerUnit,
        available,
        issuedTo: i.issuedTo,
        issuedBy: issuedBy?.name || issuedBy || "",
        receivedDate: i.issueDate,
        expiryDate: batch?.expiryDate,
        status: i.status || "pending",
        remarks: i.remarks || "",
        corrections: i.corrections || [],
      };
    });
  }

  // Common cursor logic
  static parseCursor(cursor?: string) {
    let cursorDate: Date | null = null;
    let cursorId: Types.ObjectId | null = null;

    if (cursor) {
      try {
        const [dateStr, idStr] = cursor.split('|');
        cursorDate = new Date(dateStr);
        cursorId = new Types.ObjectId(idStr);
        if (isNaN(cursorDate.getTime())) throw new Error('Invalid date');
      } catch {
        throw new BadRequestException('Invalid cursor format');
      }
    }

    return { cursorDate, cursorId };
  }

  static buildCursorFilter(cursorDate: Date | null, cursorId: Types.ObjectId | null) {
    if (cursorDate && cursorId) {
      return {
        $or: [
          { createdAt: { $lt: cursorDate } },
          { createdAt: cursorDate, _id: { $lt: cursorId } }
        ]
      };
    }
    return {};
  }

  static createNextCursor(results: any[], actualLimit: number) {
    const hasMore = results.length === actualLimit;
    const filteredResults = hasMore ? results.slice(0, actualLimit - 1) : results;

    let nextCursor: string | undefined;
    if (hasMore && filteredResults.length > 0) {
      const last = filteredResults[filteredResults.length - 1];
      nextCursor = `${last.createdAt.toISOString()}|${last._id.toString()}`;
    }

    return { hasMore, nextCursor, data: filteredResults };
  }
}