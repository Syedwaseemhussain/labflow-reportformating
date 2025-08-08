import { Injectable, BadRequestException, Logger, InternalServerErrorException,NotFoundException, ConflictException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { StockIssue, StockIssueDocument } from './schemas/stock-issue.schema';
import { InventoryItem, InventoryItemDocument } from '@modules/inventory/schemas/inventory-item.schema';
import { InventoryStock, InventoryStockDocument } from '../stock/schemas/stock.schema';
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

  ) {}

  async issue(dto: CreateStockIssueDto, labId: Types.ObjectId): Promise<StockIssue> {
      // Validate DTO using class-validator
      const validationErrors = await validate(plainToInstance(CreateStockIssueDto, dto));
      if (validationErrors.length > 0) {
        const errorMessages = validationErrors
          .flatMap(error =>
            error.constraints
              ? Object.values(error.constraints)
              : []
          );

        throw new BadRequestException(`Validation failed: ${errorMessages.join(', ')}`);
      }

      try {
        // Convert string IDs to ObjectId
        const batchId = new Types.ObjectId(dto.batchId);
        const itemId = new Types.ObjectId(dto.itemId);
        const issuedBy = new Types.ObjectId(dto.issuedBy);

        // Validate batch exists and has sufficient stock
        const batch = await this.stockModel.findOne({
          _id: batchId,
          labId,
          expiryDate: { $gt: new Date() },
          quantity: { $gte: dto.quantity }
        });

        if (!batch) {
          throw new BadRequestException('Batch not found, expired, or insufficient stock');
        }

        // Atomically decrement stock
        const update: any = { $inc: { quantity: -dto.quantity } };
        if (batch.entryMode === 'boxes' && batch.unitsPerBox) {
          const boxesIssued = Math.floor(dto.quantity / batch.unitsPerBox);
          if (boxesIssued > 0) update.$inc.numberOfBoxes = -boxesIssued;
        }
        const updatedBatch = await this.stockModel.findOneAndUpdate(
          {
            _id: batchId,
            quantity: { $gte: dto.quantity }
          },
          update,
          { new: true }
        );


        if (!updatedBatch) {
          throw new BadRequestException('Failed to update stock quantity');
        }

        // Create stock issue record
        let volumeIssued: number | undefined = undefined;

        // Fetch item details (must include 'type' and maybe 'size' field)
        const item = await this.inventoryItemModel.findById(itemId).select('type').lean();

        if (item && item.type && ['reagent', 'kit'].some(t => item.type.toLowerCase().includes(t))) {
          let sizeValNum: number | undefined = undefined;
          if (dto.size !== undefined && dto.size !== null) {
            if (typeof dto.size === 'string') {
              const parsed = parseFloat(dto.size.replace(/[^\d.]/g, ''));
              if (!isNaN(parsed)) sizeValNum = parsed;
            } else if (typeof dto.size === 'number') {
              sizeValNum = dto.size;
            }
          }
          if (typeof sizeValNum === 'number' && sizeValNum > 0) {
            volumeIssued = sizeValNum * dto.quantity;
          }
        }


        // Create stock issue record
        const issue = await this.stockIssueModel.create({
          labId,
          batchId,
          itemId,
          size: dto.size,
          quantity: dto.quantity,
          volumeIssued,
          unit: dto.unit,
          issuedTo: dto.issuedTo,
          issuedBy,
          issueDate: new Date(dto.issueDate),
          expiryDate: new Date(dto.expiryDate),
          remarks: dto.remarks,
          entryMode: dto.entryMode,
          numberOfBoxes: dto.numberOfBoxes,
          unitsPerBox: dto.unitsPerBox
        });

        this.logger.log(`Stock issued successfully: ${issue._id}`);
        return issue;
      } catch (error) {
        this.logger.error(`Stock issue failed: ${error.message}`, error.stack);
        throw error;
      }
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

  private async atomicDecrementStock(
    batchId: Types.ObjectId,
    labId: Types.ObjectId,
    quantity: number,
    currentVersion: number
  ) {
    const updatedBatch = await this.stockModel.findOneAndUpdate(
      {
        _id: batchId,
        labId,
        quantity: { $gte: quantity },
        __v: currentVersion // Using Mongoose's built-in version key
      },
      {
        $inc: {
          quantity: -quantity,
          __v: 1 // Increment version
        },
        $set: { lastIssuedAt: new Date() }
      },
      { new: true }
    );

    if (!updatedBatch) {
      throw new ConflictException('Stock was modified by another operation. Please try again.');
    }

    return updatedBatch;
  }

  private async createIssueRecord(
    dto: Omit<CreateStockIssueDto, 'batchId'|'itemId'|'issuedBy'> & {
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
    dto: AddIssuedStockCorrectionDto & { correctedBy?: string }
  ): Promise<StockIssueDocument> {
    const MIN_QUANTITY = 0;

    if (!Types.ObjectId.isValid(stockIssueId)) {
      throw new BadRequestException('Invalid Stock Issue ID');
    }

    if (!dto.quantity || dto.quantity <= MIN_QUANTITY) {
      throw new BadRequestException('Corrected quantity must be greater than zero');
    }

    // 1. Fetch the issued stock record (for validation)
    const issue = await this.stockIssueModel.findById(stockIssueId);
    if (!issue) {
      throw new NotFoundException('Issued stock record not found');
    }

    if (issue.quantity === MIN_QUANTITY) {
      throw new BadRequestException('No issued quantity left. Further corrections not allowed.');
    }

    if (dto.quantity > issue.quantity) {
      throw new BadRequestException(
        `Correction quantity (${dto.quantity}) cannot exceed currently issued quantity (${issue.quantity})`
      );
    }

    // 2. Verify batch exists
    const batch = await this.stockModel.findById(issue.batchId);
    if (!batch) {
      throw new NotFoundException('Batch not found');
    }

    // 3. Update batch (return quantity to stock, and boxes if needed)
    const inc: any = { quantity: dto.quantity };

    if (batch.entryMode === "boxes" && batch.unitsPerBox) {
      // Calculate boxes being returned (jitna possible hai, utna hi)
      const boxesToAdd = Math.floor(dto.quantity / batch.unitsPerBox);
      if (boxesToAdd > 0) {
        inc.numberOfBoxes = boxesToAdd;
      }
    }

    const batchUpdate = await this.stockModel.findByIdAndUpdate(
      issue.batchId,
      { $inc: inc },
      { new: true }
    );


    const oldQty = issue.quantity;
    const correctionQty = dto.quantity;
    const newQty = oldQty - correctionQty;

    const correctionRecord = {
      type: dto.type || 'correction',
      date: new Date(),
      quantity: correctionQty,
      unit: issue.unit,
      oldQuantity: oldQty,
      newQuantity: newQty,
      delta: -correctionQty,
      remarks: dto.remarks,
      correctedBy: this.getCorrectedBy(dto.correctedBy),
    };

    // 4. Try to update issued record **only if enough quantity remains**
    const updatedIssue = await this.stockIssueModel.findOneAndUpdate(
      {
        _id: stockIssueId,
        quantity: { $gte: correctionQty } // Guard: only update if enough remains!
      },
      {
        $set: { quantity: newQty },
        $push: { corrections: correctionRecord },
      },
      { new: true }
    ).populate([
      { path: 'batchId' },
      { path: 'itemId' },
      { path: 'issuedBy', select: 'name fullName email' },
      { path: 'corrections.correctedBy', select: 'name' },
    ]);

    if (!updatedIssue) {
      // Rollback: revert the batch update if issue update fails
      await this.stockModel.findByIdAndUpdate(
        issue.batchId,
        { $inc: { quantity: -correctionQty } }
      );
      throw new ConflictException('Insufficient quantity or concurrent modification');
    }

    return updatedIssue;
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
  async approveStockIssue(issueId: string, actionBy: string): Promise<StockIssue> {
    if (!Types.ObjectId.isValid(issueId)) {
      throw new BadRequestException('Invalid Stock Issue ID');
    }

    const issue = await this.stockIssueModel.findById(issueId);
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
    dto?: RejectStockIssueDto,
  ): Promise<StockIssue> {
    if (!Types.ObjectId.isValid(issueId)) {
      throw new BadRequestException('Invalid Stock Issue ID');
    }

    // 1. Get original pending issue
    const issue = await this.stockIssueModel.findById(issueId);
    if (!issue) throw new NotFoundException('Stock issue not found');
    if (issue.status === 'rejected') throw new ConflictException('Already rejected');
    if (issue.status === 'approved') throw new ConflictException('Already approved, cannot reject');

    const rejectedQty = dto?.quantity ?? issue.quantity;
    const receivedQty = issue.quantity - rejectedQty;

    if (rejectedQty <= 0 || rejectedQty > issue.quantity) {
      throw new BadRequestException('Invalid rejection quantity');
    }

    // ---- PARTIAL REJECTION ----
    if (rejectedQty < issue.quantity) {
      // 1. Update original: make receivedQty, set status 'approved'
      issue.quantity = receivedQty;
      issue.status = 'partial_rejection';
      issue.actionBy = new Types.ObjectId(actionBy);
      issue.actionAt = new Date();
      issue.approvalLog = `Partially received & approved by ${actionBy} at ${issue.actionAt.toISOString()}`;

      // Add correction entry for missing qty
      issue.corrections.push({
        type: 'partial_rejection', // You can use 'rejection' if schema doesn't allow 'partial_rejection'
        name: dto?.issueType || 'missing',
        date: new Date(),
        quantity: rejectedQty,
        unit: issue.unit,
        remarks: dto?.remarks || `Only ${receivedQty} out of ${receivedQty + rejectedQty} received, ${rejectedQty} missing.`,
        correctedBy: new Types.ObjectId(actionBy),
      });

      await issue.save();

      return issue;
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
    return issue;
  }






}