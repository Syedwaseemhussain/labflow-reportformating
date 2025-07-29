import { Injectable, BadRequestException, InternalServerErrorException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { SampleCollection, SampleCollectionDocument } from './schemas/sample-collection.schema';
import { StockConsumption, StockConsumptionDocument } from './schemas/stock-consumption.schema';
import { StockIssue, StockIssueDocument } from "@modules/inventory/stock-issue/schemas/stock-issue.schema";
import { InventoryItem, InventoryItemDocument } from '@modules/inventory/schemas/inventory-item.schema';
import { PatientTest, PatientTestDocument } from '@modules/laboratories/patient-tests/schemas/patient-test.schema'; // Adjust path
import { LabTest, LabTestDocument } from '@modules/laboratories/lab-tests/schemas/lab-test.schema';
import { CreateSampleCollectionDto  } from './dto/create-sample-collection.dto';
import { CreateStockConsumptionDto } from './dto/stock-consumption.dto';

export interface PatientOrder {
  id: string;
  testOrdered: string;
  orderDate: Date;
  status: string;
}

export interface PatientResult {
  _id: string;
    patientId: string;
    name: string;
    dateOfBirth?: Date;
    gender?: string;
    contact?: string;
    orders: {
      id: string;
      testOrdered: string;
      orderDate: Date;
      status: string;
    }[];
}
export interface StockConsumptionInput {
         stockItemId: string;
         quantity: number;
         batchNo: string;
         unit?: string;
       }

@Injectable()
export class SampleCollectionService {
      private readonly logger = new Logger(SampleCollectionService.name);

  constructor(
    @InjectModel(SampleCollection.name) private sampleCollectionModel: Model<SampleCollectionDocument>,
    @InjectModel(InventoryItem.name) private inventoryItemModel: Model<InventoryItemDocument>,
    @InjectModel(PatientTest.name) private patientTestModel: Model<PatientTestDocument>,
    @InjectModel(StockIssue.name) private stockIssueModel: Model<StockIssueDocument>,
    @InjectModel(LabTest.name) private labTestModel: Model<LabTestDocument>,
    @InjectModel(StockConsumption.name)private stockConsumptionModel: Model<StockConsumptionDocument>,


  ) {}


  // 1. Validation Layer
  private validateInputs(labId: string, page: number, limit: number) {
    if (!Types.ObjectId.isValid(labId)) throw new BadRequestException('Invalid lab ID');
    return {
      validatedPage: Math.max(1, page),
      validatedLimit: Math.min(Math.max(1, limit), 100)
    };
  }

  // 2. Pipeline Construction
  private buildBasePipeline(labId: string) {
    return [
      { $match: { lab: new Types.ObjectId(labId), status: "pending" } },
      {
        $lookup: {
          from: "labtests",
          localField: "test",
          foreignField: "_id",
          as: "test",
          pipeline: [{ $match: { testType: { $regex: /^pathology$/i } } }]
        }
      },
      { $unwind: "$test" },

       // Ensure requiredIds is always an array of ObjectIds or empty array
          {
            $addFields: {
              requiredIds: {
                $ifNull: [
                  { $map: { input: "$test.requiredInventory", as: "ri", in: "$$ri.itemId" } },
                  []
                ]
              }
            }
          },


      //  lookup to inventory items collection
      {
            $lookup: {
                    from: "inventoryitems",
                    let: { requiredIds: "$requiredIds" },
                    pipeline: [
                      { $match: { $expr: { $in: ["$_id", "$$requiredIds"] } } }
                    ],
                    as: "inventoryItems"
            }


      },

      {
        $lookup: {
          from: "patients",
          localField: "patient",
          foreignField: "_id",
          as: "patient"
        }
      },
      { $unwind: "$patient" }
    ];
  }

  // 3. Search Filter
  private addSearchFilter(pipeline: any[], search?: string) {
    if (!search) return;

    const regex = new RegExp(search, 'i');
    pipeline.push({
      $match: {
        $or: [
          { "patient.fullName": regex },
          { "patient.patientId": regex },
          { "patient.contactNumber": regex },
          { "test.testName": regex }
        ]
      }
    });
  }


  // 4. Grouping Stage
  private getGroupingStage() {
    return [
      // First: group by testId + patient (deduplication)
      {
        $group: {
          _id: {
            patientId: "$patient._id",
            testId: "$test._id",
          },
          testName: { $first: "$test.testName" },
          orderId: { $first: "$_id" },
          status: { $first: "$status" },
          orderDate: { $first: "$createdAt" },
          patientInfo: {
            $first: {
              patientId: "$patient.patientId",
              name: "$patient.fullName",
              dateOfBirth: "$patient.dateOfBirth",
              gender: "$patient.gender",
              contact: "$patient.contactNumber"
            }
          },
          // Get the actual tube name if exists
          actualTubeType: {
            $first: {
              $let: {
                vars: {
                  firstItem: { $arrayElemAt: ["$inventoryItems", 0] }
                },
                in: {
                  $ifNull: [
                    "$$firstItem.name",
                    "Unlabeled Tube"
                  ]
                }
              }
            }
          },
          additive: { $first: "$test.tubeAdditive" }
        }
      },

      // Filter out any documents with null patientInfo
      {
        $match: {
          "patientInfo.patientId": { $exists: true, $ne: null }
        }
      },

      // Second: regroup with proper display names
      {
        $group: {
          _id: {
            patientId: "$_id.patientId",
            // For grouping - use actual tube type if exists, else unique testId
            groupKey: {
              $cond: [
                { $and: [
                  { $ne: ["$actualTubeType", "Unlabeled Tube"] },
                  { $ifNull: ["$actualTubeType", false] }
                ]},
                "$actualTubeType",
                { $toString: "$_id.testId" }
              ]
            }
          },
          patientInfo: { $first: "$patientInfo" },
          actualTubeType: { $first: "$actualTubeType" },
          orders: {
            $push: {
              id: "$orderId",
              testId: "$_id.testId",
              testName: "$testName",
              orderDate: "$orderDate",
              status: "$status"
            }
          },
          isBatch: {
            $first: {
              $and: [
                { $ne: ["$actualTubeType", "Unlabeled Tube"] },
                { $ifNull: ["$actualTubeType", false] }
              ]
            }
          }
        }
      },

      // Third: finalize with proper display names
      {
        $addFields: {
            latestOrderDate: {
              $max: "$orders.orderDate"
            }
          }
      },

      {
        $addFields: {
          orders: {
            $sortArray: {
              input: "$orders",
              sortBy: { testName: 1 }
            }
          },
          testCount: { $size: "$orders" },
          displayTubeType: {
            $cond: [
              "$isBatch",
              "$actualTubeType",
              "Unlabeled Tube"
            ]
          },
            inventoryItems: { $first: "$inventoryItems" }
        }
      },
      {
        $addFields: {
          patientId: "$patientInfo.patientId",
          name: "$patientInfo.name",
          dateOfBirth: "$patientInfo.dateOfBirth",
          gender: "$patientInfo.gender",
          contact: "$patientInfo.contact",
          patientUniqueId: "$patientInfo.patientId"
        }
      }

    ];
  }

  // 5. Main Function
  async  getPendingPatientsPaginated(
    labId: string,
    page: number,
    limit: number,
    search?: string
  ) {
    try {
      // Input Validation
      const { validatedPage, validatedLimit } = this.validateInputs(labId, page, limit);

      // Pipeline Construction
      const pipeline = this.buildBasePipeline(labId);
      this.addSearchFilter(pipeline, search);

      // Pagination
      const [result] = await this.patientTestModel.aggregate([
        ...pipeline,
        { $match: { status: { $ne: "sample_collected" } } },
        { $sort: { createdAt: -1 } },
        ...this.getGroupingStage(),
        {
          $facet: {
            metadata: [{ $count: "total" }],
            data: [
              { $sort: { latestOrderDate: -1 } },
              { $skip: (validatedPage - 1) * validatedLimit },
              { $limit: validatedLimit }
            ]
          }
        }
      ]);

      const totalPatients = result?.metadata[0]?.total || 0;

      return {
        data: result?.data ?? [],
        totalPages: Math.ceil(totalPatients / validatedLimit),
        totalPatients
      };

    } catch (error) {
      this.logger.error(`Failed to fetch pending patients`, {
        error: error.message,
        labId,
        stack: error.stack
      });
      throw new InternalServerErrorException('Failed to fetch patient data');
    }
  }


//------------SampleCollection LabActiveStock Fetch---------------

async getSampleInventoryForTests(labId: string, testIds: string[]) {
  // 1. Get all required inventory items for these tests (yeh tum pehle hi fetch kar rahe ho)
  const tests = await this.labTestModel.find({ _id: { $in: testIds.map(id => new Types.ObjectId(id)) } }).lean();
  if (!tests || tests.length === 0) throw new BadRequestException("No tests found");

  /// 1. Group required tubes by itemId with max quantity (for sample-collection phase only)
   const tubeQuantities: { [itemId: string]: number } = {};

   tests.forEach(test => {
     (test.requiredInventory || [])
       .filter(i => i.phase === "sample-collection")
       .forEach(i => {
         const id = i.itemId.toString();
         tubeQuantities[id] = Math.max(tubeQuantities[id] || 0, i.quantity || 1);
       });
   });

   // 2. If you need as array:
   const requiredTubes = Object.entries(tubeQuantities).map(([itemId, quantity]) => ({
     itemId,
     quantity
   }));


  const uniqueItemIds = requiredTubes.map(r => new Types.ObjectId(r.itemId));


    console.log("getSampleInventoryForTests inputs:", {
      labId,
      uniqueItemIds: uniqueItemIds.map(id => id.toString()),
    });

  // 2. Find all APPROVED, NOT DELETED stock issues for these items, for this lab
  const stockRecords = await this.stockIssueModel.aggregate([
    {
      $match: {
        labId: new Types.ObjectId(labId),
        itemId: { $in: uniqueItemIds },
        status: 'approved',
        deleted: { $ne: true }
      }
    },
    {
      $lookup: {
        from: "inventoryitems",
        localField: "itemId",
        foreignField: "_id",
        as: "item"
      }
    },
    { $unwind: "$item" },

    {
        $lookup: {
          from: "inventorystocks",
          localField: "batchId",
          foreignField: "_id",
          as: "batchInfo"
        }
    },
      { $unwind: { path: "$batchInfo", preserveNullAndEmptyArrays: true } },
    {
      $project: {
        itemId: 1,
        name: "$item.name",
        batchId: 1,
        batchNo: { $ifNull: ["$batchInfo.batchNumber", "N/A"] },
        size: 1,
        available: "$quantity",
        expiry: "$expiryDate",
        unit: "$item.unit",

      }
    }
  ]);
    console.log("stockRecords raw output:", stockRecords);
  // 3. Map required quantity (for frontend info, not for validation)
  return stockRecords.map(record => {
    const req = requiredTubes.find(r => r.itemId.toString() === record.itemId.toString());

    return {
      ...record,
      required: req?.quantity || 1
    }
  });
}




//------------------------------------------ SampleCollection------------------------------------

   async validateInventoryAvailability(stockIssueId: string, requestedQty: number): Promise<void> {
      const stockIssue = await this.stockIssueModel.findById(stockIssueId);
      if (!stockIssue) {
        throw new BadRequestException(`Stock issue with id ${stockIssueId} not found.`);
      }

      if (stockIssue.status !== 'approved') {
        throw new BadRequestException(`Stock issue ${stockIssueId} is not approved for consumption.`);
      }

      if (stockIssue.quantity < requestedQty) {
        throw new BadRequestException(
          `Insufficient stock quantity in stock issue ${stockIssueId}. Available: ${stockIssue.quantity}, Requested: ${requestedQty}`
        );
      }
    }

    async createSampleCollection(dto: CreateSampleCollectionDto, labId: string) {
      // Create sample collection first
      const sample = await this.sampleCollectionModel.create({
        labId: new Types.ObjectId(labId),
        patient: new Types.ObjectId(dto.patient),
        collectionDate: new Date(dto.collectionDate),
        collectionTime: dto.collectionTime,
        sampleType: dto.sampleType,
        sampleNumber: dto.sampleNumber,
        collectedBy: new Types.ObjectId(dto.collectedBy),
        notes: dto.notes || '',
        stockConsumptions: dto.stockConsumptions || [], // Initialize with provided IDs if any
      });

      return sample;
    }

    async createStockConsumptionForSample(
      sampleCollectionId: string,
      consumptionDto: CreateStockConsumptionDto
    ): Promise<StockConsumptionDocument> {
      // Validate sample collection exists
      const sample = await this.sampleCollectionModel.findById(sampleCollectionId);
      if (!sample) {
        throw new BadRequestException(`Sample collection with id ${sampleCollectionId} not found`);
      }

      // Validate stock availability
      await this.validateInventoryAvailability(consumptionDto.batchId, consumptionDto.quantity);

      // Create the stock consumption
      const stockConsumption = await this.stockConsumptionModel.create({
        labId: new Types.ObjectId(consumptionDto.labId),
        batchId: new Types.ObjectId(consumptionDto.batchId),
        itemId: new Types.ObjectId(consumptionDto.itemId),
        size: consumptionDto.size,
        quantity: consumptionDto.quantity,
        unit: consumptionDto.unit,
        sampleCollectionId: new Types.ObjectId(sampleCollectionId),
        patientId: consumptionDto.patientId ? new Types.ObjectId(consumptionDto.patientId) : undefined,
        testId: consumptionDto.testId ? new Types.ObjectId(consumptionDto.testId) : undefined,
        consumedBy: new Types.ObjectId(consumptionDto.consumedBy),
        consumptionDate: new Date(consumptionDto.consumptionDate),
      });

      // Add the consumption to the sample collection
      await this.sampleCollectionModel.findByIdAndUpdate(
        sampleCollectionId,
        { $addToSet: { stockConsumptions: stockConsumption._id } }
      );

      return stockConsumption;
    }

    async getSampleCollections(labId: string) {
      return this.sampleCollectionModel.find({ labId: new Types.ObjectId(labId) })
        .populate('stockConsumptions')
        .lean();
    }

}
