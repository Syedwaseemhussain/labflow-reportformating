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
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';

dayjs.extend(utc);
dayjs.extend(timezone);

export interface PatientOrder {
  id: string;
  testOrdered: string;
  orderDate: Date;
  sampleStatus: string;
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
      sampleStatus: string;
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
const LAB_TIMEZONE = "Asia/Karachi";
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
 private validateInputs(
   labId: string,
   page: number,
   limit: number,
   dateFilter?: { from?: string; to?: string }
 ) {
   // 1. Validate lab ID
   if (!Types.ObjectId.isValid(labId)) {
     throw new BadRequestException('Invalid lab ID');
   }

   // 2. Date validation with enhanced checks
   let dateRange: { visitDate?: { $gte?: Date; $lt?: Date } } = {};
   let fromDate: dayjs.Dayjs | undefined;
   let toDate: dayjs.Dayjs | undefined;

   if (dateFilter?.from || dateFilter?.to) {
     // 2.1 Parse and validate dates
     const parseAndValidateDate = (
       dateStr: string | undefined,
       fieldName: string
     ): dayjs.Dayjs | undefined => {
       if (!dateStr) return undefined;
       const d = dayjs(dateStr);
       if (!d.isValid()) {
         throw new BadRequestException(
           `Invalid ${fieldName} date format. Use YYYY-MM-DD or ISO.`
         );
       }
       return d;
     };

     fromDate = parseAndValidateDate(dateFilter.from, 'start');
     toDate   = parseAndValidateDate(dateFilter.to,   'end');

     // 2.2 & 2.3: range logic
     if (fromDate && toDate && fromDate.isAfter(toDate)) {
       throw new BadRequestException('Start date cannot be after end date');
     }
     if (fromDate && toDate && toDate.diff(fromDate, 'day') > 365) {
       throw new BadRequestException('Date range cannot exceed 1 year');
     }

     // 2.4 Build the MongoDB visitDate filter
     //    (declare a local filter object)
     const visitDateFilter: { $gte?: Date; $lt?: Date } = {};

     // helper to detect if the original string had a time component
     const isTimestamp = (s?: string): s is string =>
       typeof s === 'string' && /\d{2}:\d{2}/.test(s);

     // Lower bound
     if (fromDate) {
       if (isTimestamp(dateFilter.from)) {
         // use the exact UTC timestamp the client passed
         visitDateFilter.$gte = new Date(dateFilter.from!);
       } else {
         // pure date → start of that day in Karachi
         visitDateFilter.$gte = dayjs(dateFilter.from)
           .tz(LAB_TIMEZONE)
           .startOf('day')
           .utc()
           .toDate();
       }
     }

     // Upper bound
     if (toDate) {
       if (isTimestamp(dateFilter.to)) {
         visitDateFilter.$lt = new Date(dateFilter.to!);
       } else {
         // pure date → exclude the next local day
         visitDateFilter.$lt = dayjs(dateFilter.to)
           .tz(LAB_TIMEZONE)
           .add(1, 'day')
           .startOf('day')
           .utc()
           .toDate();
       }
     }

     // Only set if we have at least one bound
     if (Object.keys(visitDateFilter).length > 0) {
       dateRange.visitDate = visitDateFilter;
     }
   }

   console.log('fromDate:', fromDate?.toISOString());
   console.log('toDate:  ', toDate?.toISOString());

   // 3. Validate pagination parameters
   const validatedPage  = Math.max(1, page);
   const validatedLimit = Math.min(Math.max(1, limit), 1000);

   return {
     validatedPage,
     validatedLimit,
     dateRange,
   };
 }


 // 2. Pipeline Construction (optimized)
 private buildBasePipeline(
   labId: string,
   dateRange: { visitDate?: { $gte?: Date; $lt?: Date } }
 ) {

     // 1. Process date range with timezone conversion
       const dateFilter: { $gte?: Date; $lt?: Date } = {};
       if (dateRange.visitDate?.$gte) {
        // const gteDate = dayjs(dateRange.visitDate.$gte).tz(LAB_TIMEZONE).startOf('day').toDate();
        const gteDate = new Date(dateRange.visitDate.$gte);
         dateFilter.$gte = gteDate;
       }
       if (dateRange.visitDate?.$lt) {
        // const lteDate = dayjs(dateRange.visitDate.$lte).tz(LAB_TIMEZONE).endOf('day').toDate();
         const ltDate = new Date(dateRange.visitDate.$lt);
         dateFilter.$lt = ltDate;
       }


   // 2. Base match with proper merging
   const baseMatch :any = {
     lab: new Types.ObjectId(labId),
     sampleStatus: "pending",  // Critical: Moved inside baseMatch
     deleted: { $ne: true },

     //...(dateRange.createdAt && { createdAt: dateRange.createdAt }) // Conditional spread
   };


   if (Object.keys(dateFilter).length > 0) {
       baseMatch.visitDate = dateFilter;
     }


   console.log('Input dateRange:', {
        ...baseMatch,
        //lab,
     gte: dateRange.visitDate?.$gte?.toISOString(),
     lt: dateRange.visitDate?.$lt?.toISOString()
   });




   return [
     // 2. Single efficient $match stage
     { $match: baseMatch }, // All conditions merged here

     // 3. Test lookup with optimized pipeline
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
               isActive: true,
               // Added validation
               "requiredInventory.phase": "sample-collection" // Ensure sample-collection items exist
             }
           },
           //{ $limit: 1 } // Since we unwind, only need first match
         ]
       }
     },
     { $unwind: { path: "$test", preserveNullAndEmptyArrays: false } }, // Strict unwind

     // 4. Tube identification (optimized)
     {
       $addFields: {
         sampleTubeItem: {
           $first: {
             $filter: {
               input: "$test.requiredInventory",
               as: "ri",
               cond: { $eq: ["$$ri.phase", "sample-collection"] }
             }
           }
         }
       }
     },

     // 5. Inventory lookup with early projection
     {
       $lookup: {
         from: "inventoryitems",
         let: { itemId: "$sampleTubeItem.itemId" },
         pipeline: [
           {
             $match: {
               $expr: { $eq: ["$_id", "$$itemId"] },
               isActive: true // Only active inventory items
             }
           },
           { $project: { _id: 0, name: 1 } } // Minimal projection
         ],
         as: "tubeInfo",
         // Performance hint for MongoDB
         //collation: { locale: "en", strength: 2 } // Case-insensitive matching if needed
       }
     },

     // 6. Final tube type determination
     {
       $addFields: {
         tubeType: {
           $ifNull: [
             { $arrayElemAt: ["$tubeInfo.name", 0] },
             "Unlabeled Tube"
           ]
         }
       }
     },

     // 7. Patient lookup with validation
     {
       $lookup: {
         from: "patients",
         localField: "patient",
         foreignField: "_id",
         as: "patient",
         pipeline: [
           { $match: { isActive: true } }, // Only active patients
           { $project: {
             fullName: 1,
             patientId: 1,
             dateOfBirth: 1,
             gender: 1,
             contactNumber: 1
           }}
         ]
       }
     },
     { $unwind: { path: "$patient", preserveNullAndEmptyArrays: true } } // Strict unwind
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
               date: "$visitDate",
               timezone: LAB_TIMEZONE  // Set your timezone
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
             orderDate: "visitDate",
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
             $project: { sampleNumber: 1, testIds: 1,collectionDate: 1 }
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
   filters?: { search?: string; fromDate?: string; toDate?: string }
 ) {
   // 1️⃣ Validate inputs (labId, page, limit, dateRange)
   const { validatedPage, validatedLimit, dateRange } =
     this.validateInputs(labId, page, limit, {
       from: filters?.fromDate,
       to:   filters?.toDate,
     });

   // 2️⃣ Build base pipeline (match, lookups + unwind of labtests & patients)
   const basePipeline = this.buildBasePipeline(labId, dateRange);

   // 3️⃣ Append optional full-text search
   const pipeline: PipelineStage[] = [
     ...basePipeline];

     if (filters?.search) {
         this.addSearchFilter(pipeline, filters.search);
       }

       // 4️⃣ now add grouping, patient‐active filter, and facet:
         pipeline.push(
           ...this.getGroupingStage(),
           { $match: { "patient.isActive": true } },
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


   // 7️⃣ Execute aggregation
   const [result] = await this.patientTestModel
     .aggregate(pipeline)
     .allowDiskUse(true)
     .option({ maxTimeMS: 30000 });

   // 8️⃣ Build and return paginated response
   const totalPatients = result?.metadata[0]?.total ?? 0;
   return {
     data:        result?.data        ?? [],
     totalPages:  Math.ceil(totalPatients / validatedLimit),
     totalPatients,
     currentPage: validatedPage
   };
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
