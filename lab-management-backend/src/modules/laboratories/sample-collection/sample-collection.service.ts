import { Injectable, BadRequestException, InternalServerErrorException, Logger  } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, PipelineStage } from 'mongoose';
import { SampleCollection, SampleCollectionDocument } from './schemas/sample-collection.schema';
import { StockConsumption, StockConsumptionDocument } from './schemas/stock-consumption.schema';
import { StockIssue, StockIssueDocument } from "@modules/inventory/stock-issue/schemas/stock-issue.schema";
import { InventoryItem, InventoryItemDocument } from '@modules/inventory/schemas/inventory-item.schema';
import { PatientTest, PatientTestDocument } from '@modules/laboratories/patient-tests/schemas/patient-test.schema'; // Adjust path
import { LabTest, LabTestDocument } from '@modules/laboratories/lab-tests/schemas/lab-test.schema';
import { CreateSampleCollectionDto,ConsumptionInputDto  } from './dto/create-sample-collection.dto';
import { TestPerformConsumptionInputDto, ConsumeTestPerformDto } from './dto/consume-test-perform.dto';
import { LabActiveStockService } from '@modules/inventory/lab-active-stock/lab-active-stock.service';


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

export interface ConsumptionData {
    labId: Types.ObjectId;
    testId: Types.ObjectId;
    itemId: Types.ObjectId;
    batchId: Types.ObjectId;
    quantity: number;
    unit: string;
    phase: string;
    consumedBy: Types.ObjectId;
    consumptionDate: Date;
    batchNo: string;
    volumeConsumed?: number;  // Make it optional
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
         itemId: string;
         batchId: string;
         quantity: number;
         unit?: string;
         phase:string;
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
    private readonly labActiveStockService: LabActiveStockService,

  ) {}

 // 1. Validate inputs (unchanged, already good)
 private validateInputs(
   labId: string,
   page: number,
   limit: number,
   dateFilter?: { from?: string; to?: string }
 ) {
   const LAB_TIMEZONE = "Asia/Karachi";

   // 1. Validate lab ID
   if (!Types.ObjectId.isValid(labId)) {
     throw new BadRequestException("Invalid lab ID");
   }

   // 2. Date filter (central logic: always PKT → UTC)
   let dateRange: { visitDate?: { $gte?: Date; $lt?: Date } } = {};

   if (dateFilter?.from || dateFilter?.to) {
     const visitDateFilter: { $gte?: Date; $lt?: Date } = {};

     if (dateFilter.from) {
       visitDateFilter.$gte = dayjs(dateFilter.from)
         .tz(LAB_TIMEZONE)
         .startOf("day")
         .utc()
         .toDate();
     }
     if (dateFilter.to) {
       visitDateFilter.$lt = dayjs(dateFilter.to)
         .tz(LAB_TIMEZONE)
         .add(1, "day")
         .startOf("day")
         .utc()
         .toDate();
     }
     if (Object.keys(visitDateFilter).length) {
       dateRange.visitDate = visitDateFilter;
     }
   }

   // 3. Validate pagination parameters
   const validatedPage = Math.max(1, page);
   const validatedLimit = Math.min(Math.max(1, limit), 1000);

   // Optional: log for debug
   //console.log("Input dateRange:", dateRange);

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
  const baseMatch: any = {
    lab: new Types.ObjectId(labId),
    status: { $ne: "sample_collected" },
    deleted: { $ne: true }
  };

  if (dateRange.visitDate) {
    baseMatch.visitDate = dateRange.visitDate;
  }
  return [
    { $match: baseMatch },

    // Join Lab Test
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
    { $unwind: { path: "$test", preserveNullAndEmptyArrays: false } },

    // Sample tube mapping (sample-collection phase)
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

    // Lookup tube info
    {
      $lookup: {
        from: "inventoryitems",
        let: { itemId: "$sampleTubeItem.itemId" },
        pipeline: [
          {
            $match: {
              $expr: { $eq: ["$_id", "$$itemId"] },
              //isActive: true
            }
          },
          { $project: { _id: 0, name: 1 } }
        ],
        as: "tubeInfo"
      }
    },
    // Final tubeType assignment (single!)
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

    // Lookup patient info
    {
      $lookup: {
        from: "patients",
        localField: "patient",
        foreignField: "_id",
        as: "patient",

      }
    },
    { $unwind: { path: "$patient", preserveNullAndEmptyArrays: false } }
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
   // Group by patient+session+tubeType (for batching)
     {
       $group: {
         _id: {
           patientId: "$patient._id",
           collectionSession: {
             $dateToString: {
               format: "%Y-%m-%dT%H:00:00Z",
               date: "$visitDate",
               timezone: LAB_TIMEZONE
             }
           },
   // CHANGED: Force separate groups for unlabeled testsss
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
         collectionDate: { $first: "$visitDate" },
         orders: {
           $push: {
             id: "$_id",
             testId: "$test._id",
             testName: "$test.testName",
             orderDate: "$visitDate",
             sampleStatus: "$sampleStatus"
           }
         }
       }
     },
   // Sample number attachment (if sample-collection exist)
     {
       $lookup: {
         from: "samplecollections",
         let: {
           patientId: "$patientInfo._id",
           orderIds: "$orders.id"
         },
         pipeline: [
           {
             $match: {
               $expr: {
                 $and: [
                   { $eq: ["$patient", "$$patientId"] },
                   {
                     $gt: [
                       {
                         $size: {
                           $setIntersection: [
                             { $ifNull: ["$testIds", []] },
                             { $ifNull: ["$$orderIds", []] }
                           ]
                         }
                       },
                       0
                     ]
                   }
                 ]
               }
             }
           },
           { $project: { sampleNumber: 1, testIds: 1, collectionDate: 1 } }
         ],
         as: "sampleCollections"
       }
     },

   // 3. Attach sample numbers to orders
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
                               cond: {
                                   $in: ["$$order.id", "$$sc.testIds"] // Match PatientTest._id with testIds
                               }
                             }
                           }
                         }
                       },
                       in: { $ifNull: ["$$collection.sampleNumber", null] }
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
                               cond: {
                                 $in: ["$$order.id", "$$sc.testIds"]
                               }
                             }
                           }
                         }
                       },
                       in: { $ifNull: ["$$collection.collectionDate", null] }
                     }
                   }
                 }
               ]
             }
           }
         }
       }
     },

     // Final projection (frontend-ready)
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
    const LAB_TIMEZONE = "Asia/Karachi";
    // 1. Convert dates to PKT->UTC
      const dateFilter: any = {};
      if (filters?.fromDate) {
        dateFilter.$gte = dayjs.tz(filters.fromDate, LAB_TIMEZONE)
          .startOf('day')
          .utc()
          .toDate();
      }
      if (filters?.toDate) {
        dateFilter.$lt = dayjs.tz(filters.toDate, LAB_TIMEZONE)
          .endOf('day')
          .utc()
          .toDate();
      }
  // 1. Validate inputs
  const { validatedPage, validatedLimit, dateRange } = this.validateInputs(
    labId,
    page,
    limit,
    {
      from: filters?.fromDate,
      to: filters?.toDate
    }
  );
        //console.log(`Fetching pending patients for lab ${labId}`);
try
{
  // 2. Build base pipeline
  const pipeline: PipelineStage[] = [
    ...this.buildBasePipeline(labId, dateRange)
  ];
  const records = await this.patientTestModel.aggregate(pipeline);
 // console.log("After grouping stage:", records.length);
  //console.log(JSON.stringify(records[0], null, 2));

  // 3. Apply search filter if exists (modified to handle type safety)
  if (filters?.search) {
    const searchFilter = {
      $match: {
        $or: [
          { "patient.fullName": new RegExp(filters.search, 'i') },
          { "patient.patientId": new RegExp(filters.search, 'i') },
          { "patient.contactNumber": new RegExp(filters.search, 'i') },
          { "test.testName": new RegExp(filters.search, 'i') }
        ]
      }
    };
    pipeline.push(searchFilter);
  }

  // 4. Add grouping stage
       pipeline.push(
         ...this.getGroupingStage(),
         {
           $facet: {
             metadata: [{ $count: "total" }],
             data: [
               { $skip: (validatedPage - 1) * validatedLimit },
               { $limit: validatedLimit }
             ],
             // Add this for collected samples count:
             collected: [
                { $match: { "orders.sampleStatus": "collected" } },
                { $group: { _id: null, count: { $sum: 1 } } }
             ]
           }
         }
       );

  // 5. Execute aggregation
  const [result] = await this.patientTestModel.aggregate(pipeline).allowDiskUse(true);
  //this.logger.log('Sample collection groups:', JSON.stringify(result?.data?.slice(0, 3), null, 2));


  // 6. Process results
  const totalPatients = result?.metadata[0]?.total ?? 0;
  return {
    data: result?.data ?? [],
    totalPages: Math.ceil(totalPatients / validatedLimit),
    totalPatients,
    totalCollected: result?.collected?.[0]?.count ?? 0,
    currentPage: validatedPage
  };
  }
  catch (error) {
         this.logger.error('Failed to fetch pending patients', {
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
    //console.log("stockRecords raw output:", stockRecords);
  // 3. Map required quantity (for frontend info, not for validation)
  return stockRecords.map(record => {
    const req = requiredTubes.find(r => r.itemId.toString() === record.itemId.toString());

    return {
      ...record,
      required: req?.quantity || 1
    }
  });
}

//------------Test Perform LabActiveStock Fetch---------------

    async getTestPerformInventoryForTests(labId: string, testIds: string[]) {
      const tests = await this.labTestModel.find({ _id: { $in: testIds.map(id => new Types.ObjectId(id)) } }).lean();
      if (!tests || tests.length === 0) throw new BadRequestException("No tests found");

      const performQuantities: { [itemId: string]: number } = {};

      tests.forEach(test => {
        (test.requiredInventory || [])
          .filter(i => i.phase === "test-perform")
          .forEach(i => {
            const id = i.itemId.toString();
            performQuantities[id] = Math.max(performQuantities[id] || 0, i.quantity || 1);
          });
      });

      const requiredItems = Object.entries(performQuantities).map(([itemId, quantity]) => ({
        itemId,
        quantity
      }));

      const uniqueItemIds = requiredItems.map(r => new Types.ObjectId(r.itemId));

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
      // 3. Map required quantity (for frontend info, not for validation)
      return stockRecords.map(record => {
        const req = requiredItems.find(r => r.itemId.toString() === record.itemId.toString());
        return {
          ...record,
          required: req?.quantity || 1
        }
      });
    }




//------------------------------------------ SampleCollection------------------------------------

   async validateStockAvailability(labId: string, consumptions: ConsumptionInputDto[]) {
     const stockPromises = consumptions.map(async (cons) => {
       // Fetch item detail
       const item = await this.inventoryItemModel.findById(cons.itemId)
         .select('name code type category')
         .lean();

       const type = String(item?.type || '').toLowerCase();

       // ✅ Calculate required in BASE-UNITS:
       // reagent => ml, kit => tests, others => pieces/vials
       let required = 0;

       if (type.includes('reagent')) {
         // Prefer explicit ml; fallback to quantity
         required = Number((cons as any).volumeConsumed ?? cons.quantity ?? 0);
       } else if (type.includes('kit')) {
         const testsUsed = Number(
           (cons as any).volumeConsumed ?? (cons as any).testsUsed ?? 0
         );
         if (testsUsed > 0) {
           // partial kit → tests
           required = testsUsed;
         } else {
           // full kit → kits * testsPerKit (if FE sent size as tests/kit)
           const kits = Number(cons.quantity ?? 0);
           const testsPerKit = Number((cons as any).size ?? 0); // keep your current 'size' usage
           required = kits * testsPerKit; // if size missing, this becomes 0 → will fail gracefully
         }
       } else {
         // non-reagent/non-kit → containers count
         required = Number(cons.quantity ?? 0);
       }

       // Debug (optional)
       // console.log({ labId, batchId: cons.batchId, itemId: cons.itemId });

       const available = await this.labActiveStockService.getAvailableStock(
         labId,
         cons.batchId,
         cons.itemId,
       );

       // console.log('available', available, 'required', required);

       return {
         required,
         available,
         itemId: cons.itemId,
         itemName: item?.name || 'Unknown Item',
         batchId: cons.batchId
       };
     });

     const results = await Promise.all(stockPromises);

     const insufficient = results.find(r => r.available < r.required);
     if (insufficient) {
       throw new BadRequestException(
         `Insufficient stock for ${insufficient.itemName} (${insufficient.itemId}). ` +
         `Available: ${insufficient.available}, Required: ${insufficient.required}`
       );
     }

     return results;
   }




   //-------------- StockConsumptionDocument for SampleCollection----------------------
    async createSampleCollection(dto: CreateSampleCollectionDto, labId: string) {
      try {
        // 1. FIRST validate stock availability
        if (dto.consumptions?.length) {
              await this.validateStockAvailability(labId, dto.consumptions);
        }

        // 2. Create SampleCollection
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

        // 3. Create consumptions if validation passed
        if (dto.consumptions && Array.isArray(dto.consumptions)) {
           for (const cons of dto.consumptions) {
                  const stockConsumption = await this.stockConsumptionModel.create({
                    labId: new Types.ObjectId(labId),
                    batchId: new Types.ObjectId(cons.batchId),
                    itemId: new Types.ObjectId(cons.itemId),
                    phase: cons.phase,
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

        // 4. Update patientTest sampleStatus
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
      } catch (error) {
        if (error?.code === 11000 && error?.keyPattern?.sampleNumber) {
          throw new BadRequestException("Sample Number already exists");
        }
        throw error; // Re-throw other errors
      }
    }

   //-------------- StockConsumptionDocument for Test-Perform----------------------
      async consumeForTestPerform(dto: ConsumeTestPerformDto, user: any) {
        const labId = user.labId;
        console.log("Labid", labId);
        if (dto.consumptions?.length) {
          await this.validateStockAvailability(labId, dto.consumptions);
        }

       for (const item of dto.consumptions) {
         // Get the inventory item to check if it's a reagent
         const inventoryItem = await this.inventoryItemModel.findById(item.itemId).lean();
         const type = String(inventoryItem?.type || '').toLowerCase();
         const unit = String(item.unit || '').toLowerCase();

          // coerce to numbers (string "1" → 1)
           const qty       = Number(item.quantity ?? 0);
           const testsUsed = Number((item as any).testsUsed ?? (item as any).volumeConsumed ?? 0);

           let quantity = qty;         // containers (kits/vials/pieces)
           let volumeConsumed = 0;     // base units (tests/ml)

           if (type === 'reagent') {
             // ml consume → base-unit
             volumeConsumed = qty;
             quantity = 0;
           } else if (type === 'kit' || unit === 'kit') {
             if (testsUsed > 0) {
               // partial kit: sirf tests minus
               quantity = 0;
               volumeConsumed = testsUsed;   // tests
             } else {
               // full kit: quantity as provided (1,2...), tests ko na chhedo
               volumeConsumed = 0;
             }
           }

           // guard: dono fields ek sath na aa jayen
           if ((type === 'kit' || type === 'reagent') && quantity > 0 && volumeConsumed > 0) {
             throw new BadRequestException('Use either quantity (full container) OR volumeConsumed (tests/ml).');
           }

           const consumptionData: ConsumptionData = {
             labId: new Types.ObjectId(labId),
             testId: new Types.ObjectId(item.testId),
             itemId: new Types.ObjectId(item.itemId),
             batchId: new Types.ObjectId(item.batchId),
             quantity,
             unit,
             phase: 'test-perform',
             consumedBy: new Types.ObjectId(user._id),
             consumptionDate: new Date(),
             batchNo: item.batchNo || '',
             ...(volumeConsumed > 0 ? { volumeConsumed } : {}),
           };

           await this.stockConsumptionModel.create(consumptionData);
       }



        if (dto.consumptions?.length) {
         const patientTestId = new Types.ObjectId(dto.consumptions[0].patientTestId);
         //const testId = new Types.ObjectId("68939a7c8add325d499abcf1");
          const found = await this.patientTestModel.findOne({ _id: patientTestId });
          console.log("Found without lab filter:", found);
          console.log('testId', patientTestId);

         const patientTest_status= await this.patientTestModel.findOneAndUpdate(
            {
               _id: patientTestId, // Query by the patient-specific test ID
               lab: new Types.ObjectId(labId),
               sampleStatus: 'collected' // Optional: only update if sample is collected
            },
            { $set: { status: "in-progress" } },
            { new: true }
         ); console.log("patientTest_status", patientTest_status);
        }

        return { success: true };
      }







    async getSampleCollections(labId: string) {
      return this.sampleCollectionModel.find({ labId: new Types.ObjectId(labId) })
        .populate('stockConsumptions')
        .lean();
    }

}
