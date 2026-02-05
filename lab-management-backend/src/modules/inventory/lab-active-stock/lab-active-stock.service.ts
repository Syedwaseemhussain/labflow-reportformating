import { Injectable, BadRequestException, InternalServerErrorException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { LabActiveStock, LabActiveStockDocument } from './schemas/lab-active-stock.schema';
import { CreateLabActiveStockDto } from './dto/create-lab-active-stock.dto';
import { StockIssue, StockIssueDocument } from '../stock-issue/schemas/stock-issue.schema';
import { StockTransformer } from './utils/stock-transformer.util';



export interface InventoryBatch {
  batchId: string;
  batchNo: string;
  available: number;
  expiry?: string;
  unit?: string;                // base unit for available (ml/tests/pcs/vials)
  size?: number | string;       // optional pack size label (e.g., "20 ml / bottle")
  issuanceId?: string;
}

export interface InventoryItem {
  itemId: string;
  name: string;
  unit: string;
  required?: number;
  type?: string;                // "Reagent", "Sample Item", etc.
  color?: string;               // optional if you group by color
  batches?: InventoryBatch[];
}

// Add interface for the batch document with timestamps
interface BatchDocument extends Document {
  _id: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
  itemId: Types.ObjectId;
  deleted?: boolean;
  // Add other properties as needed
}


@Injectable()
export class LabActiveStockService {
  private readonly logger = new Logger(LabActiveStockService.name);
  constructor(
    @InjectModel(LabActiveStock.name) private labActiveStockModel: Model<LabActiveStockDocument>,
    @InjectModel(StockIssue.name) private issuedStockModel: Model<StockIssueDocument>,

  ) { }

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
        batchId:
          (r.batchId && typeof r.batchId === "object" && "_id" in r.batchId)
            ? r.batchId._id.toString()
            : (typeof r.batchId === "string" ? r.batchId : ""),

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


  //--------------------------------Consumption Minus------------------

  private getActiveStockAfterConsumption = (
    labId: string | Types.ObjectId,
    options: { batchFilter?: string[]; itemFilter?: string[]; issuanceId?: string } = {}
  ) => {
    const pipeline = [
      {
        $match: {
          labId: new Types.ObjectId(labId),
          status: { $in: ["approved", "pending", "rejected", "partial_rejection"] },
          deleted: { $ne: true },
          ...(options.batchFilter?.length
            ? { batchId: { $in: options.batchFilter.map(id => new Types.ObjectId(id)) } }
            : {}),
          ...(options.itemFilter?.length
            ? { itemId: { $in: options.itemFilter.map(id => new Types.ObjectId(id)) } }
            : {}),
          ...(options.issuanceId
            ? { _id: new Types.ObjectId(options.issuanceId) }
            : {}),

        }
      },
      {
        $project: {
          _id: 1,
          itemId: 1,
          batchId: 1,
          quantity: 1,                       // containers
          totalBaseUnitsIssued: 1,      // base units
          testsPerKit: { $ifNull: ["$testsPerKit", 0] },           //testsPerKit
          unit: 1,
          labId: 1,
          status: 1,
          createdAt: 1,
          sizePerUnit: 1
        }
      },

      {
        $lookup: {
          from: "inventoryitems",
          localField: "itemId",
          foreignField: "_id",
          as: "item",
          pipeline: [{ $project: { name: 1, code: 1, category: 1, type: 1 } }]
        }
      },
      { $unwind: "$item" },
      {
        $lookup: {
          from: "inventorystocks",
          localField: "batchId",
          foreignField: "_id",
          as: "batch",
          pipeline: [{ $project: { batchNumber: 1, expiryDate: 1, size: 1 } }]
        }
      },
      { $unwind: "$batch" },
      {
        $lookup: {
          from: "stockconsumptions",
          //let: { labId: "$_id.labId", batchId: "$_id.batchId", itemId: "$_id.itemId" },
          let: { labId: "$labId", batchId: "$batchId", itemId: "$itemId", issuanceId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$labId", "$$labId"] },
                    { $eq: ["$batchId", "$$batchId"] },
                    { $eq: ["$itemId", "$$itemId"] },
                    { $eq: ["$issuanceId", "$$issuanceId"] }
                  ]
                }
              }
            },
            {
              $group: {
                _id: null,
                consumed: { $sum: { $ifNull: ["$quantity", 0] } },                 // count
                consumedVolume: { $sum: { $ifNull: ["$volumeConsumed", 0] } },      // ml/tests
                consumedKits: {
                  $sum: {
                    $cond: [
                      { $eq: [{ $toLower: "$unit" }, "kit"] },
                      { $ifNull: ["$quantity", 0] },
                      0
                    ]
                  }
                }
              }
            },
            { $project: { _id: 0, consumed: 1, consumedVolume: 1, consumedKits: 1 } }
          ],
          as: "consumption"
        }
      },
      {
        $project: {
          _id: 1,
          itemId: 1,  //"$itemId", //"$_id.itemId",
          batchId: 1,  //"$batchId", //"$_id.batchId",
          status: 1,   //"$status",  //$_id.status",
          itemName: "$item.name",
          itemCode: "$item.code",
          category: "$item.category",
          type: "$item.type",
          batchNumber: "$batch.batchNumber",
          //size: "$batch.size",
          quantity: 1,  //"$totalIssued",
          expiryDate: "$batch.expiryDate",
          totalIssued: 1,
          totalBaseUnitsIssued: 1,
          unit: 1,
          firstIssueDate: 1,
          sizePerUnit: 1,

          // ✅ Correct availability logic (volume for reagents/kits, base-units else, fallback to containers)
          available: {
            $cond: [
              // 1) Reagent/Kit -> volume-based (ml/tests)
              {
                $or: [
                  { $regexMatch: { input: "$item.type", regex: "reagent", options: "i" } },
                  { $regexMatch: { input: "$item.type", regex: "kit", options: "i" } }
                ]
              },
              {
                $max: [
                  {
                    $subtract: [
                      "$totalBaseUnitsIssued",
                      {
                        $add: [
                          { $ifNull: [{ $arrayElemAt: ["$consumption.consumedVolume", 0] }, 0] },
                          {
                            $multiply: [
                              {
                                $cond: [
                                  { $gt: ["$testsPerKit", 0] },
                                  "$testsPerKit",
                                  {
                                    $cond: [
                                      { $gt: ["$quantity", 0] },
                                      { $divide: ["$totalBaseUnitsIssued", "$quantity"] },
                                      0
                                    ]
                                  }
                                ]
                              },
                              { $ifNull: [{ $arrayElemAt: ["$consumption.consumedKits", 0] }, 0] }
                            ]
                          }
                        ]
                      }
                    ]//subtract
                  },
                  0
                ]
              },
              // 2) Non-reagent
              {
                $cond: [
                  // 2a) If base-units were issued (e.g., 75 vials from a box)
                  { $gt: ["$totalBaseUnitsIssued", 0] },
                  {
                    $max: [
                      {
                        $subtract: [
                          "$totalBaseUnitsIssued",
                          { $ifNull: [{ $arrayElemAt: ["$consumption.consumed", 0] }, 0] }
                        ]
                      },
                      0
                    ]
                  },
                  // 2b) Fallback: containers math for legacy rows
                  {
                    $max: [
                      {
                        $subtract: [
                          "$quantity",
                          { $ifNull: [{ $arrayElemAt: ["$consumption.consumed", 0] }, 0] }
                        ]
                      },
                      0
                    ]
                  }
                ]
              }
            ]
          }
        }
      }
    ];

    return pipeline;
  };

  async listFromIssuedStock(labId: string, page: number = 1, limit: number = 20, status: string = 'all') {
    const labObjId = new Types.ObjectId(labId);
    const skip = (page - 1) * limit;

    // 🔹 1. GLOBAL COUNTS (NO PAGINATION)
    const globalCountsRaw = await this.issuedStockModel.aggregate([
      { $match: { labId: labObjId, deleted: { $ne: true } } },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 }
        }
      }
    ]);

    const counts = {
      pending: 0,
      approved: 0,
      issues: 0,
      all: 0
    };

    globalCountsRaw.forEach(r => {
      if (r._id === "pending") counts.pending = r.count;
      if (r._id === "approved") counts.approved = r.count;
      if (r._id === "rejected" || r._id === "partial_rejection")
        counts.issues += r.count;

      counts.all += r.count;
    });

    // 🔹 2. PAGINATED DATA

    const filter: any = {
      labId: labObjId,
      deleted: { $ne: true },
      ...(status !== "all" && { status })
    };

    const [total, issuedList] = await Promise.all([
      this.issuedStockModel.countDocuments(filter),
      this.issuedStockModel.find(filter)
        .populate({
          path: 'batchId',
          populate: {
            path: 'itemId',
            model: 'InventoryItem',
            select: 'name type color itemId'
          }
        })
        .populate({ path: 'issuedBy', select: 'name' })
        .populate({ path: 'issuedTo', select: 'name' })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
    ]);

    //  console.log('DEBUG issuedTo data:', issuedList.map(item => ({
    //   id: item._id,
    //   issuedTo: item.issuedTo,
    //   issuedBy: item.issuedBy
    // })));

    const data = await StockTransformer.transformStockList(
      issuedList,
      labId,
      this.issuedStockModel,
      this.getActiveStockAfterConsumption.bind(this));

    return {
      data,
      total,
      counts,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    };
  }

  // Display in batches with nextCursor

  async listBatchesForItem(labId: Types.ObjectId, itemId: string, limit: number = 20, cursor?: string, status?: string) {
    try {
      if (!Types.ObjectId.isValid(itemId)) {
        throw new BadRequestException('Invalid item ID format');
      }

      const itemObjId = new Types.ObjectId(itemId);
      const cappedLimit = Math.min(limit, 100);
      const actualLimit = cappedLimit + 1;

      const filter: any = {
        labId,
        itemId: itemObjId,
        deleted: { $ne: true }
      };

      //  Status filter 
      if (status && status !== 'all') {
        if (status === 'issues') {
          filter.$or = [
            { status: 'rejected' },
            { status: 'partial_rejection' }
          ];
        } else {
          filter.status = status;
        }
      }

      // Cursor logic
      const { cursorDate, cursorId } = StockTransformer.parseCursor(cursor);
      Object.assign(filter, StockTransformer.buildCursorFilter(cursorDate, cursorId));

      const batches = await this.issuedStockModel
        .find(filter)
        .populate({
          path: 'batchId',
          populate: {
            path: 'itemId',
            model: 'InventoryItem',
            select: 'name type color itemId'
          }
        })
        .populate({ path: 'issuedTo', select: 'name' })
        .populate({ path: 'issuedBy', select: 'name' })
        .sort({ createdAt: -1, _id: -1 })
        .limit(actualLimit)
        .lean();

      const { hasMore, nextCursor, data: rawData } = StockTransformer.createNextCursor(batches, actualLimit);


      const data = await StockTransformer.transformStockList(
        rawData,
        labId.toString(),
        this.issuedStockModel,
        this.getActiveStockAfterConsumption.bind(this)
      );

      return {
        data,
        hasMore,
        nextCursor,
        limit: cappedLimit
      };

    } catch (error) {
      if (error instanceof BadRequestException) throw error;

      this.logger.error(`Failed to list batches for item ${itemId}: ${error.message}`, error.stack);
      throw new InternalServerErrorException('Failed to fetch batches');
    }
  }

  //---------- LabActiveStock Export-------------------
  async getAvailableStock(labId: string, batchId: string, itemId: string, issuanceId?: string): Promise<number> {
    try {
      // 1. Quick existence check first (optimization)
      const exists = await this.issuedStockModel.exists({
        labId: new Types.ObjectId(labId),
        batchId: new Types.ObjectId(batchId),
        itemId: new Types.ObjectId(itemId),
        ...(issuanceId ? { _id: new Types.ObjectId(issuanceId) } : {}),
        status: "approved",
        deleted: { $ne: true }
      });

      if (!exists) return 0; // Fast return if no stock exists

      // 2. Use your existing perfect pipeline
      const pipeline = this.getActiveStockAfterConsumption(labId, {
        batchFilter: [batchId],
        itemFilter: [itemId],
        ...(issuanceId ? { issuanceId } : {}),
      });

      // 3. Execute with debug logging
      const [result] = await this.issuedStockModel.aggregate(pipeline);
      /*console.debug('Stock calculation result:', {
        itemId,
        batchId,
        available: result?.available ?? 0
      });*/

      return result?.available ?? 0;
    } catch (error) {
      this.logger.error('Stock check failed', { labId, batchId, itemId, error: error.message });
      return 0; // Fail-safe
    }
  }

  // Final LabActiveStock with array of Batches

  async getGroupedAvailableStock(labId: string): Promise<InventoryItem[]> {
    // 1) Pull everything via pipeline
    const pipeline = [
      ...this.getActiveStockAfterConsumption(labId),
      // Add this additional match stage to ensure we only get valid stock
      {
        $match: {
          $or: [
            { available: { $gt: 0 } },
            { status: 'approved' } // Include approved items even if available=0
          ]
        }
      }
    ];
    const result = await this.issuedStockModel.aggregate(pipeline).exec();

    // 2) Keep only rows with positive availability
    const availableStock = result.filter(r => {
      return (r?.available ?? 0) > 0 || r?.status === 'approved';
    });

    // 3) Group by item (use string keys!)
    const grouped = new Map<string, InventoryItem>();

    for (const curr of availableStock) {
      const itemKey = curr?.itemId?.toString?.() ?? String(curr.itemId);
      const batchKey = curr?.batchId?.toString?.() ?? String(curr.batchId);

      if (!grouped.has(itemKey)) {
        grouped.set(itemKey, {
          itemId: itemKey,
          name: curr.itemName || 'Unknown Item',
          unit: curr.unit || 'units',
          type: curr.type || '',
          batches: []
        });
      }

      // Only add batch if it has available stock
      if ((curr.available ?? 0) > 0) {
        grouped.get(itemKey)!.batches!.push({
          batchId: batchKey,
          batchNo: curr.batchNumber || 'N/A',
          available: curr.available ?? 0,
          expiry: curr.expiryDate,
          unit: curr.unit,
          size: curr.sizePerUnit || curr.size,
          issuanceId: curr._id ?? curr.issuanceId ?? null,
        });
      }
    }

    // Sort batches by expiry (nearest first)
    for (const item of grouped.values()) {
      item.batches?.sort((a, b) => {
        const da = a.expiry ? new Date(a.expiry).getTime() : Infinity;
        const db = b.expiry ? new Date(b.expiry).getTime() : Infinity;
        return da - db; // Nearest expiry first
      });
    }

    return Array.from(grouped.values());
  }


  //---------------------For view in Stock Consumption------------
  async getAvailableStockByIssuanceId(labId: string, issuanceId: string): Promise<number> {
    try {
      // Pehle validate input (future proofing)
      if (!labId || !issuanceId) return 0;

      // 1. Directly get the issuedStock record (minimal projection for perf)
      const issued = await this.issuedStockModel.findOne(
        {
          _id: new Types.ObjectId(issuanceId),
          labId: new Types.ObjectId(labId),
          status: "approved",
          deleted: { $ne: true },
        },
        { itemId: 1, batchId: 1 }
      );

      //console.log("issued", issued);

      if (!issued?.itemId || !issued?.batchId) {
        //console.error("itemId/batchId missing in issuedStock", { issued });
        return 0;
      }

      // 2. Call your main function using those IDs
      return this.getAvailableStock(
        labId,
        issued.batchId.toString(),
        issued.itemId.toString(),
        issuanceId
      );
    } catch (error) {
      this.logger.error('Stock check by issuanceId failed', { labId, issuanceId, error: error.message });
      return 0;
    }
  }


}


