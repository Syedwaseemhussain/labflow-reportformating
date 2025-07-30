import { Injectable, BadRequestException, InternalServerErrorException, Logger  } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, PipelineStage } from 'mongoose';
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

export interface PaginatedPatientResult {
  data: Array<{
    visitId: string;
    patientId: string;
    name: string;
    dateOfBirth: Date;
    gender: string;
    contact: string;
    tubeType: string;
    visitDate: Date;
    isBatch: boolean;
    orders: Array<{
      id: Types.ObjectId;
      testId: Types.ObjectId;
      testName: string;
      orderDate: Date;
      sampleStatus: string;
      sampleNumber: string;
    }>;
    testCount: number;
  }>;
  totalPages: number;
  totalPatients: number;
  currentPage: number;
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


 // 1. Validate inputs (unchanged, already good)
 private validateInputs(labId: string, page: number, limit: number) {
   if (!Types.ObjectId.isValid(labId)) throw new BadRequestException('Invalid lab ID');
   return {
     validatedPage: Math.max(1, page),
     validatedLimit: Math.min(Math.max(1, limit), 100)
   };
 }

 // 2. Pipeline Construction (optimized)
 private buildBasePipeline(labId: string) {
   return [
     // Early filtering for better performance
     {
       $match: {
         lab: new Types.ObjectId(labId),
         status: { $ne: "sample_collected" } // Filter early
       }
     },
     {
       $lookup: {
         from: "labtests",
         localField: "test",
         foreignField: "_id",
         as: "test",
         pipeline: [
           {
             $match: {
               testType: { $regex: /^pathology$/i },
               isActive: true // Only active tests
             }
           }
         ]
       }
     },
     { $unwind: "$test" },

     // Robust sample tube identification
     {
       $addFields: {
         sampleTubeItem: {
           $first: {
             $filter: {
               input: "$test.requiredInventory",
               as: "ri",
               cond: {
                 $and: [
                   { $ifNull: ["$$ri.phase", "sample-collection"] },
                   { $eq: ["$$ri.phase", "sample-collection"] }
                 ]
               }
             }
           }
         }
       }
     },

     // Optimized inventory lookup
     {
       $lookup: {
         from: "inventoryitems",
         let: { itemId: "$sampleTubeItem.itemId" },
         pipeline: [
           {
             $match: {
               $expr: { $eq: ["$_id", "$$itemId"] }
             }
           },
           { $project: { name: 1 } } // Only get needed fields
         ],
         as: "tubeInfo"
       }
     },

     // Safe tube type determination
     {
       $addFields: {
         tubeType: {
           $cond: [
             { $and: [
               { $gt: [{ $size: "$tubeInfo" }, 0] },
               { $ifNull: ["$tubeInfo.name", false] }
             ]},
             { $arrayElemAt: ["$tubeInfo.name", 0] },
             "Unlabeled Tube"
           ]
         }
       }
     },

     // Patient lookup (unchanged)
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

 // 3. Search Filter (unchanged, already good)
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

 // 4. Grouping Stage (optimized)
 private getGroupingStage(): PipelineStage[] {
   return [
     // 1. Group by patient + session + tube type (correct)
     {
       $group: {
         _id: {
           patientId: "$patient._id",
           collectionSession: {
             $dateToString: {
               format: "%Y-%m-%dT%H:00:00Z",
               date: "$createdAt"
             }
           },
        // CHANGED: Force separate groups for unlabeled tests
           tubeType: {
             $cond: [
               {
                 $or: [
                   { $eq: [ "$tubeType", null ] },
                   { $eq: [ "$tubeType", "" ] },
                   { $eq: [ "$tubeType", "Unlabeled Tube" ] }
                 ]
               },
               { $concat: [ "Unlabeled__", { $toString: "$test._id" } ] },
               "$tubeType"
             ]
           }

         },
         patientInfo: { $first: "$patient" },
         tubeType: { $first: "$tubeType" },
         orders: {
           $push: {
             id: "$_id", // PatientTest._id
             testId: "$test._id", // LabTest._id
             testName: "$test.testName",
             orderDate: "$createdAt",
             sampleStatus: "$sampleStatus"
           }
         }
       }
     },

     // 2. Corrected lookup pipeline
     {
       $lookup: {
         from: "samplecollections",
         let: {
           patientId: "$patientInfo._id",
           orderIds: "$orders.id" // Using PatientTest._id values
         },
         pipeline: [
           {
             $match: {
               $expr: {
                 $and: [
                   { $eq: ["$patient", "$$patientId"] },
                   { $gt: [
                       { $size: {
                         $ifNull: [
                           { $setIntersection: ["$testIds", "$$orderIds"] },
                           []
                         ]
                       }},
                       0
                     ]
                   }
                 ]
               }
             }
           },
           {
             $project: {
               sampleNumber: 1,
               testIds: 1,
               collectionDate: 1
             }
           }
         ],
         as: "sampleCollections"
       }
     },

     // 3. Attach sample numbers to orders (correct)
     {
       $addFields: {
         orders: {
           $map: {
             input: "$orders",
             as: "order",
             in: {
               $mergeObjects: [
                 "$$order",
                 {
                   sampleNumber: {
                     $let: {
                       vars: {
                         collection: {
                           $first: {
                             $filter: {
                               input: "$sampleCollections",
                               as: "sc",
                               cond: { $in: ["$$order.id", "$$sc.testIds"] } // Match PatientTest._id with testIds
                             }
                           }
                         }
                       },
                       in: "$$collection.sampleNumber"
                     }
                   },
                   collectionDate: {
                     $let: {
                       vars: {
                         collection: {
                           $first: {
                             $filter: {
                               input: "$sampleCollections",
                               as: "sc",
                               cond: { $in: ["$$order.id", "$$sc.testIds"] }
                             }
                           }
                         }
                       },
                       in: "$$collection.collectionDate"
                     }
                   }
                 }
               ]
             }
           }
         }
       }
     },

     // 4. Final projection (correct)
     {
       $project: {
         _id: 0,
         patientMongoId: "$patientInfo._id",
         patientId: "$patientInfo.patientId",
         name: "$patientInfo.fullName",
         dateOfBirth: "$patientInfo.dateOfBirth",
         gender: "$patientInfo.gender",
         contact: "$patientInfo.contactNumber",
         tubeType: 1,
         isBatch: { $gt: [{ $size: "$orders" }, 1] },
         orders: {
           $sortArray: {
             input: "$orders",
             sortBy: { orderDate: 1 }
           }
         },
         collectionTime: { $toDate: "$_id.collectionSession" }
       }
     },
     { $sort: { collectionTime: -1 } }
   ];
 }
 // 5. Main function (with enhanced error handling)
 async getPendingPatientsPaginated(
   labId: string,
   page: number,
   limit: number,
   search?: string
 ) {
   try {
     const { validatedPage, validatedLimit } = this.validateInputs(labId, page, limit);

     const pipeline: PipelineStage[] = [
       ...this.buildBasePipeline(labId),
     ];

     if (search) {
       pipeline.push(this.buildSearchStage(search));
     }

     pipeline.push(
       ...this.getGroupingStage(),
       {
         $facet: {
           metadata: [{ $count: "total" }],
           data: [
             { $skip: (validatedPage - 1) * validatedLimit },
             { $limit: validatedLimit }
           ]
         }
       }
     );

     const [result] = await this.patientTestModel.aggregate(pipeline);
     this.logger.log('Sample collection groups:', JSON.stringify(result?.data?.slice(0, 3), null, 2));

     const totalPatients = result?.metadata[0]?.total || 0;
    return {
       data: result?.data ?? [],
       totalPages: Math.ceil(totalPatients / validatedLimit),
       totalPatients,
       currentPage: validatedPage
     };
   } catch (error) {
     this.logger.error('Failed to fetch pending patients', {
       error: error.message,
       labId,
       stack: error.stack
     });
     throw new InternalServerErrorException('Failed to fetch patient data');
   }
 }

 private buildSearchStage(search: string): PipelineStage {
   // Escape special regex characters in search term
   const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
   const regex = new RegExp(escapedSearch, 'i');

   return {
     $match: {
       $or: [
         { "patient.fullName": regex },
         { "patient.patientId": regex },
         { "patient.contactNumber": regex },
         { "test.testName": regex },
         // Additional searchable fields if needed:
         { "patient.email": regex },
         { "test.shortNames": regex }
       ]
     }
   } as PipelineStage.Match;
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


    /*console.log("getSampleInventoryForTests inputs:", {
      labId,
      uniqueItemIds: uniqueItemIds.map(id => id.toString()),
    });*/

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
      // 1. SampleCollection create karo (stockConsumptions: [])
      const sample = await this.sampleCollectionModel.create({
        labId: new Types.ObjectId(labId),
        patient: new Types.ObjectId(dto.patient),
        testIds: dto.testIds.map(id => new Types.ObjectId(id)),
        collectionDate: new Date(dto.collectionDate),
        collectionTime: dto.collectionTime,
        sampleType: dto.sampleType,
        sampleNumber: dto.sampleNumber,
        collectedBy: new Types.ObjectId(dto.collectedBy),
        notes: dto.notes || '',
        stockConsumptions: [],
      });

      // 2. Inventory consumptions process karo
      if (dto.consumptions && Array.isArray(dto.consumptions)) {
        for (const cons of dto.consumptions) {
          const stockConsumption = await this.stockConsumptionModel.create({
            labId: new Types.ObjectId(labId),
            batchId: new Types.ObjectId(cons.batchId),
            itemId: new Types.ObjectId(cons.stockItemId),
            quantity: cons.quantity,
            unit: cons.unit,
            sampleCollectionId: sample._id,
            patientId: sample.patient,
            consumedBy: sample.collectedBy,
            consumptionDate: new Date(),
            batchNo: cons.batchNo,

          });

          await this.sampleCollectionModel.findByIdAndUpdate(
            sample._id,
            { $addToSet: { stockConsumptions: stockConsumption._id } }
          );
        }
      }
  // 3). SampleCollection Status Update
    if (dto.testIds && Array.isArray(dto.testIds)) {
        await this.patientTestModel.updateMany(
          {
            _id: { $in: dto.testIds.map(id => new Types.ObjectId(id)) },
            lab: new Types.ObjectId(labId)
          },
          { $set: { sampleStatus: "collected" } }
        );
      }

      return this.sampleCollectionModel.findById(sample._id)
      .populate('stockConsumptions')
      .populate('testIds');
    }



    async getSampleCollections(labId: string) {
      return this.sampleCollectionModel.find({ labId: new Types.ObjectId(labId) })
        .populate('stockConsumptions')
        .lean();
    }

}
