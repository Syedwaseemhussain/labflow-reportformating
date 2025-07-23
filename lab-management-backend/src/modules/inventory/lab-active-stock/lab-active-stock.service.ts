import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { LabActiveStock, LabActiveStockDocument } from './schemas/lab-active-stock.schema';
import { CreateLabActiveStockDto } from './dto/create-lab-active-stock.dto';
import { StockIssue, StockIssueDocument } from '../stock-issue/schemas/stock-issue.schema';

@Injectable()
export class LabActiveStockService {
  constructor(
    @InjectModel(LabActiveStock.name) private labActiveStockModel: Model<LabActiveStockDocument>,
    @InjectModel(StockIssue.name) private issuedStockModel: Model<StockIssueDocument>
  ) {}

  // Stock issue -> always pending
  async add(dto: CreateLabActiveStockDto & { labId: string }) {
    return this.labActiveStockModel.create({ ...dto, status: 'pending' });
  }

  /* Lab attendant approves
  async approve(id: string, approvedBy: string) {
    return this.labActiveStockModel.findByIdAndUpdate(
      id,
      { status: 'approved', approvedBy, approvedAt: new Date() },
      { new: true }
    );
  }

  // Reject
  async reject(id: string, rejectedBy: string) {
    return this.labActiveStockModel.findByIdAndUpdate(
      id,
      { status: 'rejected', rejectedBy, rejectedAt: new Date() },
      { new: true }
    );
  }*/

  // List with filter
  async list(labId: string, status: 'pending' | 'approved' | 'rejected' | 'all' = 'approved') {
    const filter: any = { labId, deleted: { $ne: true } };
    if (status !== 'all') filter.status = status;
    return this.labActiveStockModel.find(filter).lean();
  }

  async listFromIssuedStock(labId: string,page: number = 1,limit: number = 20, status: string = 'all' ) {
      // Always ensure ObjectId
      const labObjId = new Types.ObjectId(labId);
      const filter: any = { labId: labObjId, deleted: { $ne: true } };
        if (status !== "all") filter.status = status;

      // Apply skip/limit for pagination
      const skip = (page - 1) * limit;

        // 1. Get total count for ALL matching records (without pagination)
      const total = await this.issuedStockModel.countDocuments(filter);

      // Pending stocks for this lab (customize status if needed)
      const issuedList = await this.issuedStockModel.find({
        labId: labObjId,
        // If you have status, add: status: 'pending',
        deleted: { $ne: true },
      })
        .populate({
              path: 'batchId',
              populate: { path: 'itemId', model: 'InventoryItem', select: 'name type color itemId' }
            })
            .populate({ path: 'issuedBy', select: 'name' })
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean();

         console.log("Issued stock fetched for lab:", labId, issuedList.length);

      // Map to LabActiveStockTable format
      const data = issuedList.map(i => {
        let batchObj: any = null;
        let itemObj: any = null;

        // 1. Check batchId is object and not ObjectId
        if (i.batchId && typeof i.batchId === 'object' && '_id' in i.batchId) {
          batchObj = i.batchId;
          // 2. Check itemId is object and not ObjectId
          if (batchObj.itemId && typeof batchObj.itemId === 'object' && 'name' in batchObj.itemId) {
            itemObj = batchObj.itemId;
          }
        }

        return {
          id: i._id?.toString?.() || "",
          itemId:
            (itemObj?._id?.toString?.()) ||
            (batchObj && batchObj.itemId && batchObj.itemId._id?.toString?.()) ||
            (batchObj && typeof batchObj.itemId === "string" && batchObj.itemId) ||
            (i.itemId?.toString?.()) ||
            "",
          itemName: itemObj?.name || "",
          itemCode: itemObj?.itemId || "",
          type: itemObj?.type || "",
          color: itemObj?.color || "",
          batchId: batchObj?._id?.toString?.() || (typeof i.batchId === "string" ? i.batchId : ""),
          batchNumber: batchObj?.batchNumber || "",
          size: batchObj?.size || "",
          quantity: i.quantity,
          unit: i.unit,
          issuedTo: i.issuedTo,
          issuedBy:
            i.issuedBy && typeof i.issuedBy === "object" && "name" in i.issuedBy
              ? (i.issuedBy as any).name
              : (typeof i.issuedBy === "string" ? i.issuedBy : ""),


          receivedDate: i.issueDate,
          expiryDate: i.expiryDate,
          status: i.status || "pending",
          remarks: i.remarks || "",
          corrections: i.corrections || [],
        };
      });
        if (data.length) {
          console.log("Sample mapped object:", JSON.stringify(data[0], null, 2));
        }


      return {
        data,
        total,
        page,
        limit,
       totalPages: Math.ceil(total / limit)
      };
    }
}
