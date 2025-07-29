import { Injectable, BadRequestException } from '@nestjs/common';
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
  //------- To Display in Lab Sample Collection. Approved stock---------------
  async listSampleAndPPEApproved(labId: string | { $oid: string }) {
     // console.log("SERVICE labId", labId, typeof labId);
    // Defensive labId extraction
    const labObjId =
      typeof labId === "string" && labId.length === 24
        ? new Types.ObjectId(labId)
        : labId && typeof labId === "object" && "$oid" in labId
        ? new Types.ObjectId(labId.$oid)
        : undefined;

    if (!labObjId) throw new BadRequestException("labId is not a valid ObjectId");

    const raw = await this.issuedStockModel
      .find({
        labId: labObjId,
        status: "approved",
        deleted: { $ne: true },
        //type: { $in: ["Sample Item", "PPE/Consumable"] },
      })
      .populate("itemId")
      .populate("batchId")
      .sort({ name: 1 })
      .lean();

    const grouped: Record<string, any> = {};
    for (const r of raw) {
      // Always get item as object (populated) or blank object
      const item: any =
        r.itemId && typeof r.itemId === "object" && "_id" in r.itemId
          ? r.itemId
          : {};

      // Key must always be string (ObjectId)
      const key =
        item._id?.toString?.() ||
        (typeof r.itemId === "object" && "$oid" in r.itemId
          ? r.itemId.$oid
          : typeof r.itemId === "string"
          ? r.itemId
          : "") ||
        "";

      if (!grouped[key]) {
        grouped[key] = {
          itemId: key,
          name: item.name ?? "Unknown",
          unit: item.unit ?? "",
          required: item.required ?? undefined,
          batches: [],
        };
      }
      grouped[key].batches.push({
        batchId: r._id?.toString?.(),
        batchNo:
            (r.batchId && typeof r.batchId === "object" && "batchNumber" in r.batchId && r.batchId.batchNumber)
              ? r.batchId.batchNumber
              : ((r as any).batchNumber || (r as any).batchNo || ""),
        available: (r as any).available ?? (r as any).quantity ?? 0,
        expiry: (r as any).expiry || (r as any).expiryDate || "",
      });




    }
    return Object.values(grouped);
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

         //console.log("Issued stock fetched for lab:", labId, issuedList.length);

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

      return {
        data,
        total,
        page,
        limit,
       totalPages: Math.ceil(total / limit)
      };
    }
}
