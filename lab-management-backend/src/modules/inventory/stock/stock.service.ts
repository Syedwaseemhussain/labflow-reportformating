// src/inventory/stock/stock.service.ts
import { Injectable, NotFoundException, BadRequestException  } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, FilterQuery, PipelineStage  } from 'mongoose';
import { InventoryStock, InventoryStockDocument } from './schemas/stock.schema';
import { CreateStockDto } from './dto/create-stock.dto';


interface PaginatedStockResponse {
  data: any[]; // Replace with proper type interface
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

@Injectable()
export class StockService {
  constructor(
    @InjectModel(InventoryStock.name) private stockModel: Model<InventoryStockDocument>,
  ) {}

  async create(dto: CreateStockDto, labId: Types.ObjectId): Promise<InventoryStock> {
    const stock = new this.stockModel({
      ...dto,
      labId,
      itemId: new Types.ObjectId(dto.itemId), // <<< YAHAN manual cast!
    });
    return stock.save();
  }

  async findAll(labId: Types.ObjectId): Promise<InventoryStock[]> {
    return this.stockModel.find({ labId, deleted: false })
    .sort({ createdAt: -1 })
    .populate('itemId')
    .lean();
  }

  async findOne(id: Types.ObjectId, labId: Types.ObjectId): Promise<InventoryStock> {
    const stock = await this.stockModel.findOne({ _id: id, labId, deleted: false }).lean();
    if (!stock) throw new NotFoundException('Stock not found');
    return stock;
  }

  async update(id: Types.ObjectId, dto: Partial<CreateStockDto>, labId: Types.ObjectId): Promise<InventoryStock> {
    if (dto.itemId && !Types.ObjectId.isValid(dto.itemId)) {
        throw new BadRequestException('Invalid itemId');
      }

    const updateDto: any = { ...dto };
    if (dto.itemId) {
      updateDto.itemId = new Types.ObjectId(dto.itemId);
    }
    const updated = await this.stockModel.findOneAndUpdate(
      { _id: id, labId, deleted: false },
         updateDto,
      { new: true },
    ).lean();
    if (!updated) throw new NotFoundException('Stock not found or not accessible');
    return updated;
  }


  async remove(id: Types.ObjectId, labId: Types.ObjectId): Promise<{ success: boolean }> {
    const res = await this.stockModel.findOneAndUpdate(
      { _id: id, labId, deleted: false },
      { deleted: true, deletedAt: new Date() },
      { new: true },
    );

    if (!res) throw new NotFoundException('Stock not found or already deleted');
    return { success: true };
  }


  // stock.service.ts
  async findGroupedStockPaginated(
    labId: Types.ObjectId,
    page: number = 1,
    pageSize: number = 10
  ): Promise<PaginatedStockResponse> {
    const skip = (page - 1) * pageSize;

    // Main aggregation pipeline with explicit PipelineStage typing
    const dataPipeline: PipelineStage[] = [
      { $match: { labId, deleted: false } },
      {
        $lookup: {
          from: 'inventoryitems',
          localField: 'itemId',
          foreignField: '_id',
          as: 'item'
        }
      },
      { $unwind: '$item' },
      { $match: { 'item.deleted': { $ne: true } } },
      {
        $group: {
          _id: {
            itemId: '$item._id',
            name: '$item.name',
            color: '$item.color',
            type: '$item.type',
            category: '$item.category',
            lowStockThreshold: '$item.lowStockThreshold',
          },
          batches: {
            $push: {
              id: '$_id',
              batchNumber: '$batchNumber',
              quantity: '$quantity',
              unit: '$unit',
              size: '$size',
              expiryDate: '$expiryDate',
              receivedDate: '$receivedDate',
              supplierName: '$supplierName',
              entryMode: '$entryMode',
              numberOfBoxes: '$numberOfBoxes',
              unitsPerBox: '$unitsPerBox',
              lowStockThreshold: '$lowStockThreshold',
            }
          },
          totalQuantity: { $sum: '$quantity' }
        }
      },
      {
        $project: {
          _id: 0,
          itemId: '$_id.itemId',
          name: '$_id.name',
          color: '$_id.color',
          type: '$_id.type',
          category: '$_id.category',
          lowStockThreshold: '$_id.lowStockThreshold',
          batches: 1,
          totalQuantity: 1
        }
      },
      { $sort: { name: 1 } },
      { $skip: skip },
      { $limit: pageSize }
    ];

    // Count pipeline
    const countPipeline: PipelineStage[] = [
      { $match: { labId, deleted: false } },
      {
        $lookup: {
          from: 'inventoryitems',
          localField: 'itemId',
          foreignField: '_id',
          as: 'item'
        }
      },
      { $unwind: '$item' },
      { $match: { 'item.deleted': { $ne: true } } },
      { $group: { _id: '$item._id' } },
      { $count: 'total' }
    ];

    const [data, countResult] = await Promise.all([
      this.stockModel.aggregate(dataPipeline).exec(),
      this.stockModel.aggregate(countPipeline).exec()
    ]);

    const total = countResult[0]?.total || 0;

    return {
      data: data.map(item => ({
          ...item,
          isLowStock: item.totalQuantity <= (item.lowStockThreshold ?? 5)
        })),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize)
    };
  }




    /**
     * Fetch paginated batches for one item, within a lab.
     */
    async findBatchesByItem(
      labId: Types.ObjectId,
      itemId: string,
      limit = 50,
      cursor?: string,
      size?: string,
    ): Promise<{
      batches: InventoryStock[];
      nextCursor?: string;
      hasMore: boolean;
    }> {
      // Validate itemId format early
      if (!Types.ObjectId.isValid(itemId)) {
        throw new BadRequestException('Invalid item ID format');
      }

      const MAX_LIMIT = 100;
      const cappedLimit = Math.min(limit, MAX_LIMIT);
      const actualLimit = cappedLimit + 1; // Fetch one extra to check for more items

      // Parse cursor safely
      let cursorDate: Date | null = null;
      let cursorId: Types.ObjectId | null = null;

      if (cursor) {
        try {
          const [dateStr, idStr] = cursor.split('|');
          cursorDate = new Date(dateStr);
          cursorId = new Types.ObjectId(idStr);

          if (isNaN(cursorDate.getTime())) {
            throw new Error('Invalid cursor date');
          }
        } catch (err) {
          throw new BadRequestException('Invalid cursor format');
        }
      }

      // Build filter
      const filter: FilterQuery<InventoryStock> = {
        labId,
        itemId: new Types.ObjectId(itemId),
        deleted: false,
        ...(size && { size }), // Only add size if provided
      };

      // Add cursor condition if exists
      if (cursorDate && cursorId) {
        filter.$or = [
          { receivedDate: { $lt: cursorDate } },
          {
            receivedDate: cursorDate,
            _id: { $lt: cursorId }
          },
        ];
      }

      // Execute query
      const batches = await this.stockModel
        .find(filter)
        .sort({ receivedDate: -1, _id: -1 })
        .limit(actualLimit)
        .lean();

      // Determine if there are more items
      const hasMore = batches.length === actualLimit;
      const results = hasMore ? batches.slice(0, -1) : batches;

      // Generate next cursor if needed
      let nextCursor: string | undefined;
      if (hasMore && results.length > 0) {
        const last = results[results.length - 1];
        nextCursor = `${last.receivedDate.toISOString()}|${last._id.toString()}`;
      }

      return {
        batches: results,
        nextCursor,
        hasMore,
      };
    }

    /**
         * Fetch re order within a lab.
    */
    async findReorderSuggestions(
        labId: Types.ObjectId,
        buffer: number = 2,
        includeUnits: boolean = false
      ): Promise<any[]> {
        const pipeline: any[] = [
          // 1. Filter stock entries for this lab (and not deleted)
          {
            $match: {
              deleted: false,
              labId,
            },
          },
          // 2. Group by itemId, sum quantities for each item
          {
            $group: {
              _id: "$itemId",
              totalQuantity: { $sum: "$quantity" },
            },
          },
          // 3. Lookup details from inventoryitems collection
          {
            $lookup: {
              from: "inventoryitems",
              localField: "_id",
              foreignField: "_id",
              as: "itemDetails",
            },
          },
          // 4. Unwind details (we expect one per itemId)
          { $unwind: "$itemDetails" },
          // 5. Filter out deleted items (very important)
          { $match: { "itemDetails.deleted": { $ne: true } } },
          // 6. Add calculated & passthrough fields
          {
            $addFields: {
              lowStockThreshold: "$itemDetails.lowStockThreshold",
              criticalThreshold: "$itemDetails.criticalThreshold",
              name: "$itemDetails.name",
              reorderQuantity: "$itemDetails.reorderQuantity",
              vendor: "$itemDetails.vendor",
              unit: { $ifNull: ["$itemDetails.defaultEntryMode", "pieces"] }, // fallback
              piecesPerUnit: { $ifNull: ["$itemDetails.piecesPerUnit", 1] }, // fallback
            },
          },
          // 7. Only include items whose total is <= (threshold + buffer)
          {
            $match: {
              $expr: {
                $lte: [
                  "$totalQuantity",
                  { $add: ["$lowStockThreshold", buffer] },
                ],
              },
            },
          },
          // 8. Build fields for frontend (conditionally include display fields)
          {
            $project: {
              _id: 0,
              id: { $toString: "$_id" },
              name: 1,
              totalQuantity: 1,
              lowStockThreshold: 1,
              criticalThreshold: 1,
              reorderQuantity: 1,
              vendor: 1,
              unit: 1,
              piecesPerUnit: 1,
              isCritical: {
                $lte: ["$totalQuantity", "$criticalThreshold"],
              },
              // Frontend "Current: X [unit] / Threshold: Y [unit] (Z pieces)" fields
              ...(includeUnits && {
                displayQuantity: {
                  $concat: [
                    { $toString: "$totalQuantity" },
                    " ",
                    "$unit",
                    " (",
                    { $toString: { $multiply: ["$totalQuantity", "$piecesPerUnit"] } },
                    " pieces)",
                  ],
                },
                displayThreshold: {
                  $concat: [
                    { $toString: "$lowStockThreshold" },
                    " ",
                    "$unit",
                    " (",
                    { $toString: { $multiply: ["$lowStockThreshold", "$piecesPerUnit"] } },
                    " pieces)",
                  ],
                },
              }),
            },
          },
        ];

        // Run aggregation
        const results = await this.stockModel.aggregate(pipeline);
        console.log("Data", results);
        return results;
      }
    //}


}
