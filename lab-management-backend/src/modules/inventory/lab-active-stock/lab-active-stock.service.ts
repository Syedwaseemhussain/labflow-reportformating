import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { LabActiveStock, LabActiveStockDocument } from './schemas/lab-active-stock.schema';
import { CreateLabActiveStockDto } from './dto/create-lab-active-stock.dto';
import { StockIssue, StockIssueDocument } from '../stock-issue/schemas/stock-issue.schema';


export interface InventoryBatch {
  batchId: string;
  batchNo: string;
  available: number;
  expiry?: string;
}

export interface InventoryItem {
  itemId: string;
  name: string;
  unit: string;
  required?: number;
  batches?: InventoryBatch[];
}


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


//--------------------------------Consumption Minus------------------

private getActiveStockAfterConsumption = (
  labId: string | Types.ObjectId,
  options: { batchFilter?: string[]; itemFilter?: string[] } = {}
) => {
  const pipeline = [
    {
      $match: {
        labId: new Types.ObjectId(labId),
        status: "approved",
        deleted: { $ne: true },
        ...(options.batchFilter?.length ? {
          batchId: { $in: options.batchFilter.map(id => new Types.ObjectId(id)) }
        } : {}),
        ...(options.itemFilter?.length ? {
          itemId: { $in: options.itemFilter.map(id => new Types.ObjectId(id)) }
        } : {}),
      }
    },
    {
      $project: {
        itemId: 1,
        batchId: 1,
        quantity: 1,
        volumeIssued: 1,
        unit: 1,
        labId: 1,
        createdAt: 1
      }
    },
    {
      $group: {
        _id: {
          itemId: "$itemId",
          batchId: "$batchId"
        },
        totalIssued: { $sum: "$quantity" },
        totalVolumeIssued: { $sum: "$volumeIssued" },   // ADD THIS!
        unit: { $first: "$unit" },
        firstIssueDate: { $min: "$createdAt" }
      }
    },
    {
      $lookup: {
        from: "inventoryitems",
        localField: "_id.itemId",
        foreignField: "_id",
        as: "item",
        pipeline: [{
          $project: {
            name: 1,
            code: 1,
            category: 1,
            type: 1,
          }
        }]
      }
    },
    { $unwind: "$item" },
    {
      $lookup: {
        from: "inventorystocks",
        localField: "_id.batchId",
        foreignField: "_id",
        as: "batch",
        pipeline: [{
          $project: {
            batchNumber: 1,
            expiryDate: 1,
            size: 1,
          }
        }]
      }
    },
    { $unwind: "$batch" },
    {
      $lookup: {
        from: "stockconsumptions",
        let: { batchId: "$_id.batchId", itemId: "$_id.itemId", labId: "$labId" },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ["$batchId", "$$batchId"] },
                  { $eq: ["$itemId", "$$itemId"] },
                  { $eq: ["$labId", "$$labId"] }
                ]
              }
            }
          },
          {
            $group: {
              _id: null,
              consumed: { $sum: "$quantity" },
              consumedVolume: { $sum: { $ifNull: ["$volumeConsumed", 0] } }
            }
          },
          {
            $project: {
              _id: 0,
              consumed: 1,
              consumedVolume: 1
            }
          }
        ],
        as: "consumption"
      }
    },
    {
      $project: {
        _id: 0,
        itemId: "$_id.itemId",
        batchId: "$_id.batchId",
        itemName: "$item.name",
        itemCode: "$item.code",
        category: "$item.category",
        type: "$item.type",
        batchNumber: "$batch.batchNumber",
        size: "$batch.size",
        expiryDate: "$batch.expiryDate",
        totalIssued: 1,
        totalVolumeIssued: 1,
        unit: 1,
        firstIssueDate: 1,
        available: {
          $cond: [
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
                    "$totalVolumeIssued",
                    { $ifNull: [{ $arrayElemAt: ["$consumption.consumedVolume", 0] }, 0] }
                  ]
                },
                0
              ]
            },
            {
              $max: [
                {
                  $subtract: [
                    "$totalIssued",
                    { $ifNull: [{ $arrayElemAt: ["$consumption.consumed", 0] }, 0] }
                  ]
                },
                0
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

    // Base filter
    const filter: any = {
      labId: labObjId,
      deleted: { $ne: true },
      ...(status !== "all" && { status })
    };

    // Get paginated issued stocks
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
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
    ]);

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
    }, [] as {itemId: string, batchId: string}[]);

    // Get available quantities only if we have valid pairs
    let availMap = new Map<string, number>();
    if (validPairs.length > 0) {
      const batchIds = validPairs.map(p => new Types.ObjectId(p.batchId));

      const activeStockAgg = await this.issuedStockModel.aggregate([

        {
          $match: {
            labId: labObjId,
            status: 'approved',
            deleted: { $ne: true },
            batchId: { $in: batchIds }
          }
        },
        {
          $group: {
            _id: { itemId: "$itemId", batchId: "$batchId" },
            issued: { $sum: "$quantity" }
          }
        },
        {
          $lookup: {
            from: "stockconsumptions",
            let: { batchId: "$_id.batchId" },
            pipeline: [
              { $match: { $expr: { $eq: ["$batchId", "$$batchId"] } } },
              { $group: { _id: null, consumed: { $sum: "$quantity" } } }
            ],
            as: "consumed"
          }
        },
        {
          $project: {
            itemId: "$_id.itemId",
            batchId: "$_id.batchId",
            available: {
              $subtract: [
                "$issued",
                { $ifNull: [{ $arrayElemAt: ["$consumed.consumed", 0] }, 0] }
              ]
            }
          }
        }

      ]);
        console.log(activeStockAgg);
      availMap = new Map(
        activeStockAgg.map(e => [
          `${e.itemId.toString()}_${e.batchId.toString()}`,
          e.available
        ])
      );
    }

    // Transform data with available quantities
    const data = issuedList.map(i => {
      const batch = i.batchId as any;
      const item = batch?.itemId;
      const issuedBy = i.issuedBy as any;

      const itemId = item?._id?.toString() || i.itemId?.toString() || "";
      const batchId = batch?._id?.toString() || i.batchId?.toString() || "";

      return {
        id: i._id.toString(),
        itemId,
        itemName: item?.name || "",
        itemCode: item?.itemId || "",
        type: item?.type || "",
        color: item?.color || "",
        batchId,
        batchNumber: batch?.batchNumber || "",
        size: batch?.size || "",
        quantity: i.quantity,
        unit: i.unit,
        available: availMap.get(`${itemId}_${batchId}`) ?? 0,
        issuedTo: i.issuedTo,
        issuedBy: issuedBy?.name || issuedBy || "",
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

//---------- LabActiveStock Export-------------------
  async getAvailableStock(labId: string, batchId: string, itemId: string): Promise<number> {
    try {
      // 1. Quick existence check first (optimization)
      const exists = await this.issuedStockModel.exists({
        labId: new Types.ObjectId(labId),
        batchId: new Types.ObjectId(batchId),
        itemId: new Types.ObjectId(itemId),
        status: "approved",
        deleted: { $ne: true }
      });

      if (!exists) return 0; // Fast return if no stock exists

      // 2. Use your existing perfect pipeline
      const pipeline = this.getActiveStockAfterConsumption(labId, {
        batchFilter: [batchId],
        itemFilter: [itemId]
      });

      // 3. Execute with debug logging
      const [result] = await this.issuedStockModel.aggregate(pipeline);
      console.debug('Stock calculation result:', {
        itemId,
        batchId,
        available: result?.available ?? 0
      });

      return result?.available ?? 0;
    } catch (error) {
      console.error('Stock check failed:', { labId, batchId, itemId, error });
      return 0; // Fail-safe
    }
  }

  // Final LabActiveStock with array of Batches

  async getGroupedAvailableStock(labId: string): Promise<InventoryItem[]> {

      // 1. Get all available stock using existing pipeline
    const pipeline = this.getActiveStockAfterConsumption(labId);
    const result = await this.issuedStockModel.aggregate(pipeline).exec();

    // 2. Filter out items with zero availability
      const availableStock = result.filter(item => item.available > 0);

    // 3. Group by item
    const groupedItems = availableStock.reduce((acc, curr) => {
        if (!acc[curr.itemId]) {
          acc[curr.itemId] = {
            itemId: curr.itemId,
            name: curr.itemName,
            unit: curr.unit,
            type: curr.type,
            batches: []
          };
        }

        acc[curr.itemId].batches.push({
          batchId: curr.batchId,
          batchNo: curr.batchNumber,
          available: curr.available,
          expiry: curr.expiryDate,
          unit: curr.unit,
          size: curr.size
        });

        return acc;
    }, {} as Record<string, InventoryItem>);
      console.log(JSON.stringify(Object.values(groupedItems), null, 2));

      return Object.values(groupedItems);
  }


}


