import { Injectable, BadRequestException, HttpException, Logger, InternalServerErrorException, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { StockIssue, StockIssueDocument } from './schemas/stock-issue.schema';
import { InventoryItem, InventoryItemDocument } from '@modules/inventory/schemas/inventory-item.schema';
import { InventoryStock, InventoryStockDocument } from '../stock/schemas/stock.schema';
import { StockConsumption, StockConsumptionDocument } from '@/modules/laboratories/sample-collection/schemas/stock-consumption.schema';
import { CreateStockIssueDto, AddIssuedStockCorrectionDto } from './dto/create-stock-issue.dto';
import { PaginationDto } from './dto/pagination.dto';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { RejectStockIssueDto } from './dto/reject-stock-issue.dto';


@Injectable()
export class StockIssueService {
  private readonly logger = new Logger(StockIssueService.name);

  constructor(
    @InjectModel(StockIssue.name) private stockIssueModel: Model<StockIssueDocument>,
    @InjectModel(InventoryStock.name) private stockModel: Model<InventoryStockDocument>,
    @InjectModel(InventoryItem.name) private inventoryItemModel: Model<InventoryItemDocument>,
    @InjectModel(StockConsumption.name)
    private stockConsumptionModel: Model<StockConsumptionDocument>,

  ) { }

  async issue(dto: CreateStockIssueDto, labId: Types.ObjectId): Promise<StockIssue> {
    // Validate DTO (keep your existing)
    const validationErrors = await validate(plainToInstance(CreateStockIssueDto, dto));
    if (validationErrors.length > 0) throw new BadRequestException(validationErrors);

    // Parse IDs
    const batchId = new Types.ObjectId(dto.batchId);
    const itemId = new Types.ObjectId(dto.itemId);
    const issuedBy = new Types.ObjectId(dto.issuedBy);
    const issuedTo = new Types.ObjectId(dto.issuedTo);

    // Load batch + item, ensure not deleted/expired
    const [batch, item] = await Promise.all([
      this.stockModel.findOne({
        _id: batchId, labId, deleted: { $ne: true }, expiryDate: { $gt: new Date() }
      }).lean(),
      this.inventoryItemModel.findOne({ _id: itemId, labId, deleted: { $ne: true } }, { unit: 1 }).lean(),
    ]);
    if (!batch) throw new BadRequestException('Batch not found or expired');
    if (!item) throw new BadRequestException('Item not found');

    // Mode-specific calculations
    const entryMode = dto.entryMode ?? 'total';
    const qty = Number(dto.quantity);
    if (!Number.isFinite(qty) || qty <= 0) throw new BadRequestException('quantity must be > 0');

    // for container modes, force integer qty
    //if (['boxes', 'bottles', 'kits'].includes(entryMode)) qty = Math.floor(qty);

    let sizePerUnit = 1;
    switch (entryMode) {
      case 'boxes':
        if (!dto.unitsPerBox) throw new BadRequestException('unitsPerBox required for boxes');
        sizePerUnit = Number(dto.unitsPerBox);
        break;
      case 'bottles':
        if (!dto.volumePerBottle) throw new BadRequestException('volumePerBottle required for bottles');
        sizePerUnit = Number(dto.volumePerBottle);
        break;
      case 'kits':
        if (!dto.testsPerKit) throw new BadRequestException('testsPerKit required for kits');
        sizePerUnit = Number(dto.testsPerKit);
        break;
      case 'total':
        sizePerUnit = 1;
        break;
    }
    const totalBaseUnitsIssued = entryMode === 'total' ? qty : qty * sizePerUnit;

    // Atomic decrement: guard and decrement the right counters
    const cond: any = { _id: batchId, labId, quantity: { $gte: qty } };
    const inc: any = { quantity: -qty };

    if (entryMode === 'boxes') {
      cond.numberOfBoxes = { $gte: qty };
      inc.numberOfBoxes = -qty;
    } else if (entryMode === 'bottles') {
      cond.numberOfBottles = { $gte: qty };
      inc.numberOfBottles = -qty;
    } else if (entryMode === 'kits') {
      cond.numberOfKits = { $gte: qty };
      inc.numberOfKits = -qty;
    } else {
      cond.quantity = { $gte: qty };
    }

    const updatedBatch = await this.stockModel.findOneAndUpdate(cond, { $inc: inc }, { new: true });
    if (!updatedBatch) throw new BadRequestException('Insufficient stock or concurrent update');
    let newSize = await this.calcBatchSize(updatedBatch);
    if (updatedBatch.size !== newSize) {
      await this.stockModel.updateOne({ _id: updatedBatch._id }, { $set: { size: newSize } });
    }

    // Create issue (unit from item; snapshot batch)
    const issue = await this.stockIssueModel.create({
      labId,
      batchId,
      itemId,
      quantity: qty,
      unit: item.unit,
      entryMode,
      sizePerUnit,
      totalBaseUnitsIssued,
      issuedTo,
      issuedBy,
      issueDate: dto.issueDate ? new Date(dto.issueDate) : new Date(),
      batchNumber: batch.batchNumber,
      batchExpiry: batch.expiryDate,
      // raw fields for UI display
      ...(entryMode === 'boxes' && { numberOfBoxes: dto.numberOfBoxes, unitsPerBox: dto.unitsPerBox }),
      ...(entryMode === 'bottles' && { numberOfBottles: dto.numberOfBottles, volumePerBottle: dto.volumePerBottle }),
      ...(entryMode === 'kits' && { numberOfKits: dto.numberOfKits, testsPerKit: dto.testsPerKit }),
      remarks: dto.remarks,
    });

    return issue;
  }

  private validateIssueRequest(dto: CreateStockIssueDto): void {
    if (dto.quantity <= 0) {
      throw new BadRequestException('Quantity must be greater than zero');
    }

    if (!Types.ObjectId.isValid(dto.batchId) ||
      !Types.ObjectId.isValid(dto.itemId) ||
      !Types.ObjectId.isValid(dto.issuedBy)) {
      throw new BadRequestException('Invalid ID format');
    }

    if (dto.issueDate && new Date(dto.issueDate) > new Date()) {
      throw new BadRequestException('Issue date cannot be in the future');
    }
  }

  private async validateBatch(batchId: Types.ObjectId, labId: Types.ObjectId) {
    const batch = await this.stockModel.findOne({
      _id: batchId,
      labId,
      expiryDate: { $gt: new Date() },
      status: 'active'
    }).lean();

    if (!batch) {
      throw new BadRequestException('Batch not found, expired, or inactive');
    }

    return batch;
  }
  // Update tge size in InventoryStoks on correction & issue
  private async calcBatchSize(batch) {
    switch (batch.entryMode) {
      case 'boxes': return (batch.numberOfBoxes ?? 0) * (batch.unitsPerBox ?? 1);
      case 'bottles': return (batch.numberOfBottles ?? 0) * (batch.volumePerBottle ?? 1);
      case 'kits': return (batch.numberOfKits ?? 0) * (batch.testsPerKit ?? 1);
      case 'total': default: return batch.quantity ?? 0;
    }
  }

  // Update Size with Issue & Correction

  private async createIssueRecord(
    dto: Omit<CreateStockIssueDto, 'batchId' | 'itemId' | 'issuedBy'> & {
      batchId: Types.ObjectId;
      itemId: Types.ObjectId;
      issuedBy: Types.ObjectId;

      labId: Types.ObjectId;
    },
    batch: any
  ) {
    try {
      const issueData = {
        labId: dto.labId,
        batchId: dto.batchId,
        itemId: dto.itemId,
        issuedBy: dto.issuedBy,
        issueDate: dto.issueDate ? new Date(dto.issueDate) : new Date(),
        quantity: dto.quantity,
        issuedTo: dto.issuedTo,
        remarks: dto.remarks ?? '',
        entryMode: dto.entryMode,
        numberOfBoxes: dto.numberOfBoxes,
        unitsPerBox: dto.unitsPerBox,
        remainingStock: batch.quantity,
        batchDetails: {
          batchNumber: batch.batchNumber,
          expiryDate: batch.expiryDate
        }
      };

      return await this.stockIssueModel.create(issueData);
    } catch (error) {
      // Compensation: Revert stock decrement if issue creation fails
      await this.stockModel.findByIdAndUpdate(
        dto.batchId,
        { $inc: { quantity: dto.quantity } }
      );
      throw new InternalServerErrorException('Failed to create issue record. Stock has been reverted.');
    }
  }

  private handleIssueError(error: any): never {
    this.logger.error(`Stock issue failed: ${error.message}`, error.stack);

    if (error instanceof BadRequestException ||
      error instanceof ConflictException) {
      throw error;
    }

    if (error.name === 'MongoError' && error.code === 11000) {
      throw new ConflictException('Duplicate issue detected');
    }

    throw new InternalServerErrorException('Failed to process stock issue');
  }


  /**
   * Add a correction entry to a stock issue and adjust the batch quantity accordingly
   * (Non-transactional version for standalone MongoDB)
   */

  async addCorrection(
    stockIssueId: string,
    dto: AddIssuedStockCorrectionDto & { correctedBy?: string },
    labId: Types.ObjectId
  ): Promise<StockIssueDocument> {
    const MIN_QUANTITY = 0;

    // 1. Input Validation
    if (!Types.ObjectId.isValid(stockIssueId)) {
      throw new BadRequestException('Invalid Stock Issue ID format');
    }

    if (!dto.quantity || dto.quantity <= MIN_QUANTITY) {
      throw new BadRequestException('Quantity must be positive');
    }

    // 2. Fetch Records
    const issue = await this.stockIssueModel.findOne({
      _id: stockIssueId,
      labId
    });
    if (!issue) throw new NotFoundException('Stock issue not found');

    if (issue.quantity <= MIN_QUANTITY) {
      throw new BadRequestException('No quantity left to correct');
    }

    if (dto.quantity > issue.quantity) {
      throw new BadRequestException(
        `Cannot correct ${dto.quantity} when only ${issue.quantity} remains`
      );
    }

    const batch = await this.stockModel.findOne({
      _id: issue.batchId,
      labId
    });
    if (!batch) throw new NotFoundException('Source batch not found');

    // Ensure entryMode is defined and valid
    if (!issue.entryMode) {
      throw new BadRequestException('Entry mode is not defined');
    }

    // 3. Calculate Batch Updates
    const inc: any = {};
    const correctionQty = dto.quantity;
    const sizePerUnit = issue.sizePerUnit || 1;
    const baseUnitsToIncrement = correctionQty * sizePerUnit;
    const newIssueQty = issue.quantity - correctionQty;
    const newBaseUnitsIssued = (issue.totalBaseUnitsIssued || 0) - baseUnitsToIncrement;

    // Handle different entry modes
    if (issue.entryMode === 'total') {
      inc.quantity = correctionQty;
      inc.totalBaseUnitsIssued = newBaseUnitsIssued;
    }
    else if (['boxes', 'bottles', 'kits'].includes(issue.entryMode)) {
      if (!issue.sizePerUnit || issue.sizePerUnit <= 0) {
        throw new BadRequestException(`Invalid sizePerUnit for ${issue.entryMode}`);
      }

      const containerField = `numberOf${issue.entryMode.charAt(0).toUpperCase()}${issue.entryMode.slice(1)}`;
      inc.quantity = correctionQty;
      inc[containerField] = correctionQty;
      inc.totalBaseUnitsIssued = baseUnitsToIncrement;
    }
    else {
      throw new BadRequestException(`Unsupported entryMode: ${issue.entryMode}`);
    }

    // 4. Update Batch First
    const updatedBatch = await this.stockModel.findByIdAndUpdate(
      { _id: issue.batchId, labId },
      { $inc: inc },
      { new: true }
    );

    if (!updatedBatch) {
      throw new ConflictException('Batch update failed');
    }
    // ✅ 4b. Recalculate size after correction
    const newSize = await this.calcBatchSize(updatedBatch);
    if (updatedBatch.size !== newSize) {
      await this.stockModel.updateOne({ _id: updatedBatch._id }, { $set: { size: newSize } });
    }

    // 5. Prepare Correction Record
    const correctionRecord = {
      type: dto.type || 'correction',
      date: new Date(),
      quantity: correctionQty,
      unit: issue.unit,
      oldQuantity: issue.quantity,
      newQuantity: newIssueQty,
      delta: -correctionQty,
      remarks: dto.remarks || '',
      correctedBy: this.getCorrectedBy(dto.correctedBy),
    };

    // 6. Update Stock Issue with Rollback Guard
    try {
      const updatedIssue = await this.stockIssueModel.findOneAndUpdate(
        { _id: stockIssueId, quantity: { $gte: correctionQty } },
        {
          $set: { quantity: newIssueQty, totalBaseUnitsIssued: newBaseUnitsIssued },
          $push: { corrections: correctionRecord },
        },
        {
          new: true,
          populate: [
            { path: 'batchId' },
            { path: 'itemId' },
            { path: 'issuedBy', select: 'name email' },
            { path: 'corrections.correctedBy', select: 'name' }
          ]
        }
      );

      if (!updatedIssue) {
        // Rollback batch update
        await this.stockModel.findByIdAndUpdate(
          { _id: issue.batchId, labId },
          { $inc: this.reverseIncrement(inc) }
        );
        throw new ConflictException('Stock issue update failed - changes reverted');
      }
      if (newIssueQty === 0) {
        await this.stockIssueModel.updateOne(
          { _id: stockIssueId },
          { $set: { status: 'corrected' } }
        );
        updatedIssue.status = 'corrected'; // (optional: local value bhi update kr do)
      }


      return updatedIssue;
    } catch (error) {
      // If any error occurs during issue update, rollback batch
      await this.stockModel.findByIdAndUpdate(
        { _id: issue.batchId, labId },
        { $inc: this.reverseIncrement(inc) }
      );
      this.logger.error(`Correction failed: ${error.message}`);

      if (error instanceof HttpException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to process correction');
    }
  }
  private reverseIncrement(inc: any): any {
    const reverse: any = {};
    for (const key in inc) {
      reverse[key] = -inc[key];
    }
    return reverse;
  }
  private getCorrectedBy(correctedBy?: string | any): string | undefined {
    if (typeof correctedBy === 'object' && correctedBy && '_id' in correctedBy) {
      return correctedBy._id;
    }
    return correctedBy;
  }


  async findAll(
    labId: Types.ObjectId,
    pagination?: PaginationDto
  ): Promise<{ data: StockIssue[]; pagination: { total: number; page: number; limit: number; totalPages: number } }> {
    const { limit = 10, page = 1 } = pagination || {};

    try {
      const [results, total] = await Promise.all([
        this.stockIssueModel
          .find({ labId })
          .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .populate([
            { path: 'itemId' },
            { path: 'batchId' },
            { path: 'issuedBy', select: 'name fullName email' },
            { path: 'issuedTo', select: 'name fullName email' },
            { path: 'corrections.correctedBy', select: 'name' }
          ])
          .lean(),
        this.stockIssueModel.countDocuments({ labId }),
      ]);

      return {
        data: results as StockIssue[],
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      this.logger.error(`Failed to fetch stock issues: ${error.message}`);
      throw new InternalServerErrorException('Failed to fetch stock issues');
    }
  }

  async findById(labId: Types.ObjectId, id: Types.ObjectId): Promise<StockIssue | null> {
    try {
      const issue = await this.stockIssueModel
        .findOne({ _id: id, labId })
        .populate([
          { path: 'itemId' },
          { path: 'batchId' },
          { path: 'issuedBy', select: 'name fullName email' },
          { path: 'corrections.correctedBy', select: 'name' }
        ])
        .lean();

      if (!issue) {
        throw new BadRequestException('Stock issue not found');
      }

      return issue;
    } catch (error) {
      this.logger.error(`Failed to fetch stock issue: ${error.message}`);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to fetch stock issue');
    }
  }

  //----------- Issued Stock Approved------
  // PATCH: Approve Stock Issue
  async approveStockIssue(issueId: string, actionBy: string, labId: Types.ObjectId): Promise<StockIssue> {
    if (!Types.ObjectId.isValid(issueId)) {
      throw new BadRequestException('Invalid Stock Issue ID');
    }

    const issue = await this.stockIssueModel.findOne({ _id: issueId, labId })
    if (!issue) throw new NotFoundException('Stock issue not found');
    if (issue.status === 'approved') throw new ConflictException('Already approved');
    if (issue.status === 'rejected') throw new ConflictException('Cannot approve a rejected record');

    issue.status = 'approved';
    issue.actionBy = new Types.ObjectId(actionBy);
    issue.actionAt = new Date();
    issue.approvalLog = `Approved by ${actionBy} at ${issue.actionAt.toISOString()}`;
    await issue.save();

    return issue;
  }

  // PATCH: Reject Stock Issue
  async rejectStockIssue(
    issueId: string,
    actionBy: string,
    labId: Types.ObjectId,
    dto?: RejectStockIssueDto,
  ): Promise<StockIssue[]> {
    if (!Types.ObjectId.isValid(issueId)) {
      throw new BadRequestException('Invalid Stock Issue ID');
    }

    // 1. Get original pending issue
    const issue = await this.stockIssueModel.findOne({
      _id: issueId,
      labId
    });
    if (!issue) throw new NotFoundException('Stock issue not found');
    if (issue.status === 'rejected') throw new ConflictException('Already rejected');
    if (issue.status === 'approved') throw new ConflictException('Already approved, cannot reject');

    const rejectedQty = dto?.quantity ?? issue.quantity;
    const receivedQty = issue.quantity - rejectedQty;

    if (rejectedQty <= 0 || rejectedQty > issue.quantity) {
      throw new BadRequestException('Invalid rejection quantity');
    }

    // helper: add back function
    const addBack = async (qty: number) => {
      const inc: any = { quantity: qty };
      if (issue.entryMode === 'boxes') inc.numberOfBoxes = qty;
      if (issue.entryMode === 'bottles') inc.numberOfBottles = qty;
      if (issue.entryMode === 'kits') inc.numberOfKits = qty;
      await this.stockModel.findOneAndUpdate(
        { _id: issue.batchId, labId },
        { $inc: inc }
      );
    };

    // ---- PARTIAL REJECTION ----
    if (rejectedQty < issue.quantity) {
      // 1. Update existing as partial_rejection (REJECTED PART)
      issue.quantity = rejectedQty;
      issue.available = 0;
      issue.status = 'partial_rejection';
      // ---- SET THESE FIELDS: ----
      if (issue.entryMode === 'kits') issue.numberOfKits = rejectedQty;
      if (issue.entryMode === 'boxes') issue.numberOfBoxes = rejectedQty;
      if (issue.entryMode === 'bottles') issue.numberOfBottles = rejectedQty;
      issue.totalBaseUnitsIssued = rejectedQty * (issue.sizePerUnit || 1);
      issue.received = [];
      issue.rejected = [{
        quantity: rejectedQty,
        date: new Date(),
        status: 'partial_rejection',
        remarks: dto?.remarks || '',
      }];
      issue.actionBy = new Types.ObjectId(actionBy);
      issue.actionAt = new Date();
      issue.approvalLog = `Partially rejected by ${actionBy} at ${issue.actionAt.toISOString()}`;
      await issue.save();

      // 2. Create new "approved" record (APPROVED PART)
      const { _id, ...rest } = issue.toObject();

      // --- Manually set fields for APPROVED doc ---
      const approvedDocPayload = {
        labId: issue.labId,
        batchId: issue.batchId,
        itemId: issue.itemId,
        unit: issue.unit,
        sizePerUnit: issue.sizePerUnit,
        issueDate: issue.issueDate,
        issuedBy: issue.issuedBy,
        issuedTo: issue.issuedTo,
        entryMode: issue.entryMode,
        // For boxes:
        ...(issue.entryMode === "boxes" && {
          numberOfBoxes: receivedQty,
          unitsPerBox: issue.unitsPerBox,
        }),
        // For bottles:
        ...(issue.entryMode === "bottles" && {
          numberOfBottles: receivedQty,
          volumePerBottle: issue.volumePerBottle,
        }),
        // For kits:
        ...(issue.entryMode === "kits" && {
          numberOfKits: receivedQty,
          testsPerKit: issue.testsPerKit,
        }),
        quantity: receivedQty,
        available: receivedQty,
        totalBaseUnitsIssued: receivedQty * (issue.sizePerUnit || 1),
        status: "approved",
        received: [{
          quantity: receivedQty,
          date: new Date(),
          status: "approved",
          remarks: dto?.remarks || '',
        }],
        rejected: [],
        actionBy: new Types.ObjectId(actionBy),
        actionAt: new Date(),
        approvalLog: `Partially approved by ${actionBy} at ${new Date().toISOString()}`,
        createdAt: new Date(),
        updatedAt: new Date(),
        corrections: [],
        type: issue.type,
      };
      const approvedDoc = await this.stockIssueModel.create(approvedDocPayload);


      return [issue, approvedDoc];
    }



    // ---- FULL REJECTION ----
    // Mark original issue as rejected, qty stays same
    issue.status = 'rejected';
    issue.actionBy = new Types.ObjectId(actionBy);
    issue.actionAt = new Date();
    issue.approvalLog = `Rejected by ${actionBy} at ${issue.actionAt.toISOString()}`;

    issue.corrections.push({
      type: 'rejection',
      name: dto?.issueType || 'rejection',
      date: new Date(),
      quantity: rejectedQty,
      unit: issue.unit,
      remarks: dto?.remarks || '',
      correctedBy: new Types.ObjectId(actionBy),
    });

    await issue.save();
    return [issue];
  }


  //-------------------------------Stock Consumption View-------------------------



  async getIssuedConsumptionTrace(issuanceId: string, labId: string) {
    const results = await this.stockConsumptionModel.aggregate([
      // 1. Match correct records
      {
        $match: {
          issuanceId: new Types.ObjectId(issuanceId),
          labId: new Types.ObjectId(labId),
        },
      },
      // 2. Convert IDs if needed (handle string IDs)
      {
        $addFields: {
          patientIdResolved: {
            $cond: [
              { $eq: [{ $type: "$patientId" }, "string"] },
              { $toObjectId: "$patientId" },
              "$patientId",
            ],
          },
          testIdResolved: {
            $cond: [
              { $eq: [{ $type: "$testId" }, "string"] },
              { $toObjectId: "$testId" },
              "$testId",
            ],
          },
          consumedByResolved: {
            $cond: [
              { $eq: [{ $type: "$consumedBy" }, "string"] },
              { $toObjectId: "$consumedBy" },
              "$consumedBy",
            ],
          },
        },
      },
      // 3. Lookup SampleCollection (for fallback)
      {
        $lookup: {
          from: "samplecollections",
          localField: "sampleCollectionId",
          foreignField: "_id",
          as: "sampleCollection",
        },
      },
      { $unwind: { path: "$sampleCollection", preserveNullAndEmptyArrays: true } },

      // 4. Fallback to sampleCollection IDs if not present in root
      {
        $addFields: {
          patientIdFinal: { $ifNull: ["$patientIdResolved", "$sampleCollection.patientId"] },
          testIdFinal: {
            $cond: [
              { $eq: ["$phase", "sample-collection"] },
              { $ifNull: [{ $arrayElemAt: ["$sampleCollection.testIds", 0] }, "$testIdResolved"] }, // first testId
              "$testIdResolved"
            ]
          },
        },
      },

      // 5. Lookup Patient
      {
        $lookup: {
          from: "patients",
          let: { pid: "$patientIdFinal", labId: "$labId" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$_id", "$$pid"] },
                    { $eq: ["$labId", "$$labId"] }
                  ]
                }
              }
            }
          ],
          as: "patient"
        }
      },
      { $unwind: { path: "$patient", preserveNullAndEmptyArrays: true } },

      // 6. Lookup Test
      {
        $lookup: {
          from: "labtests",
          let: { pid: "$testIdFinal", labId: "$labId" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$_id", "$$pid"] },
                    { $eq: ["$labId", "$$labId"] }
                  ]
                }
              }
            }
          ],
          as: "test",
        },
      },
      { $unwind: { path: "$test", preserveNullAndEmptyArrays: true } },

      // 7. Lookup Consumed By User
      {
        $lookup: {
          from: "users",
          let: { pid: "$consumedByResolved", labId: "$labId" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$_id", "$$pid"] },
                    { $eq: ["$labId", "$$labId"] }
                  ]
                }
              }
            }
          ],
          as: "consumedByUser",
        },
      },
      { $unwind: { path: "$consumedByUser", preserveNullAndEmptyArrays: true } },

      // 8. Final frontend-safe projection
      {
        $project: {
          _id: 1,
          dateTime: "$consumptionDate",
          // Always show both patientName & testName
          patientName: { $ifNull: ["$patient.fullName", "-"] },
          testName: { $ifNull: ["$test.testName", "-"] },

          // Foolproof consumedQuantity & unit
          consumedQuantity: {
            $cond: [
              {
                $and: [
                  { $eq: ["$phase", "test-perform"] },
                  { $gt: ["$volumeConsumed", 0] }
                ]
              },
              "$volumeConsumed",
              { $ifNull: ["$quantity", 0] }
            ]
          },
          unit: {
            $ifNull: ["$unit", "-"]
          },

          consumedBy: { $ifNull: ["$consumedByUser.name", "-"] },
          phase: { $ifNull: ["$phase", "-"] },
          issuedTo: { $ifNull: ["$issuedTo", "-"] },
          // Always show remarks (quickconsume, test-perform, etc.)
          notes: {
            $cond: [
              { $ifNull: ["$notes", false] },
              "$notes",
              { $ifNull: ["$sampleCollection.remarks", "-"] }
            ]
          },
        }
      },

      { $sort: { dateTime: -1 } },
    ]);
    // For backend debug, remove after confirming
    //console.log('Batch Trace results', results?.length);
    //console.log('Batch results', results);

    return results;
  }




}