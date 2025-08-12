// src/modules/inventory/stock/stock.types.ts
import { ObjectId } from 'mongoose';

export interface PaginatedStockResponse {
  data: StockItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface StockItem {
  itemId: ObjectId;
  name: string;
  color?: string;
  type: string;
  category: string;
  lowStockThreshold?: number;
  batches: StockBatch[];
  totalQuantity: number;
}

export interface StockBatch {
  id: ObjectId;
  batchNumber: string;
  quantity: number;
  unit: string;
  size?: string;
  expiryDate?: string;
  receivedDate?: string;
  supplierName?: string;
  entryMode?: string;
  numberOfBoxes?: number;
  unitsPerBox?: number;
  numberOfBottles?: number;
  volumePerBottle?: number;
  numberOfKits?: number;
  testsPerKit?: number;
  lowStockThreshold?: number;
}