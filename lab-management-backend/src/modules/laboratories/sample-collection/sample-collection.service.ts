import { Injectable, BadRequestException, InternalServerErrorException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, PipelineStage } from 'mongoose';
import { SampleCollection, SampleCollectionDocument } from './schemas/sample-collection.schema';
import { StockConsumption, StockConsumptionDocument } from './schemas/stock-consumption.schema';
import { StockIssue, StockIssueDocument } from "@modules/inventory/stock-issue/schemas/stock-issue.schema";
import { InventoryItem, InventoryItemDocument } from '@modules/inventory/schemas/inventory-item.schema';
import { PatientTest, PatientTestDocument } from '@modules/laboratories/patient-tests/schemas/patient-test.schema'; // Adjust path
import { LabTest, LabTestDocument } from '@modules/laboratories/lab-tests/schemas/lab-test.schema';
import { CreateSampleCollectionDto, ConsumptionInputDto } from './dto/create-sample-collection.dto';
import { TestPerformConsumptionInputDto, ConsumeTestPerformDto } from './dto/consume-test-perform.dto';
import { CreateStockConsumptionDto } from './dto/stock-consumption.dto';
import { LabActiveStockService } from '@modules/inventory/lab-active-stock/lab-active-stock.service';
import { Invoice, InvoiceDocument } from '@modules/finances/invoices/schemas/invoice.schema';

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
  issuanceId?: Types.ObjectId;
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
  phase: string;
}
const LAB_TIMEZONE = "Asia/Karachi";   //TimeZone

@Injectable()
export class SampleCollectionService {
  private readonly logger = new Logger(SampleCollectionService.name);

  constructor(
    @InjectModel(SampleCollection.name) private sampleCollectionModel: Model<SampleCollectionDocument>,
    @InjectModel(InventoryItem.name) private inventoryItemModel: Model<InventoryItemDocument>,
    @InjectModel(PatientTest.name) private patientTestModel: Model<PatientTestDocument>,
    @InjectModel(StockIssue.name) private stockIssueModel: Model<StockIssueDocument>,
    @InjectModel(LabTest.name) private labTestModel: Model<LabTestDocument>,
    @InjectModel(StockConsumption.name) private stockConsumptionModel: Model<StockConsumptionDocument>,
    @InjectModel(Invoice.name) private readonly invoiceModel: Model<InvoiceDocument>,
    private readonly labActiveStockService: LabActiveStockService,

  ) { }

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
      status: {
        $ne: "sample_collected",
        $nin: ["cancelled"] // ✅ Sample collection ke liye relevant statuses only
      },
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

      {
        // Instead of mapping all, filter to include only consumables
        $addFields: {
          tubeRequirements: {
            $filter: {
              input: {
                $map: {
                  input: "$test.requiredInventory",
                  as: "tr",
                  in: {
                    itemId: {
                      $cond: [
                        { $eq: [{ $type: "$$tr.itemId" }, "objectId"] },
                        "$$tr.itemId",
                        { $toObjectId: "$$tr.itemId" }
                      ]
                    },
                    quantity: "$$tr.quantity",
                    phase: "$$tr.phase",
                    type: "$$tr.type"  // <-- IF YOU STORE type in requiredInventory!
                  }
                }
              },
              as: "tube",
              cond: {
                $and: [
                  { $eq: ["$$tube.phase", "sample-collection"] },
                  // Only allow type undefined, "consumable", "tube", "container", "needle", "syringe", "swab", etc.
                  // Exclude reagents/kits/slides
                  { $not: [{ $in: [{ $toLower: "$$tube.type" }, ["reagent", "kit", "slide"]] }] }
                ]
              }
            }
          }
        }

      },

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
          let: { itemIds: "$tubeRequirements.itemId" },
          pipeline: [
            {
              $match: {
                $expr: { $in: ["$_id", "$$itemIds"] },
                //isActive: true
              }
            },
            { $project: { _id: 1, name: 1 } }
          ],
          as: "tubeInfo"
        }
      },
      // Final tubeType assignment (single!)
      {
        $addFields: {
          tubeType: {
            $cond: [
              { $gt: [{ $size: "$tubeInfo" }, 0] },
              {
                $reduce: {
                  input: "$tubeInfo",
                  initialValue: "",
                  in: {
                    $concat: [
                      "$$value",
                      { $cond: [{ $eq: ["$$value", ""] }, "", " + "] },
                      "$$this.name"
                    ]
                  }
                }
              },
              "Unlabeled Tube"
            ]
          }
        }
      },

      // Lookup patient info
      {
        $lookup: {
          from: "patients",
          let: { pid: "$patient", labId: new Types.ObjectId(labId) },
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
          as: "patient",

        }
      },
      { $unwind: { path: "$patient", preserveNullAndEmptyArrays: false } },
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
          { "test.testName": regex },
          { "invoices.referenceId": regex },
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

            // ✅ UNIQUE GROUPING BY TUBE SET
            tubeSet: {
              $reduce: {
                input: "$tubeRequirements",
                initialValue: "",
                in: {
                  $concat: [
                    "$$value",
                    { $toString: "$$this.itemId" },
                    ":",
                    { $toString: "$$this.quantity" },
                    "|"
                  ]
                }
              }
            },

            // CHANGED: Force separate groups for unlabeled testsss
            tubeType: {
              $cond: [
                {
                  $or: [
                    { $eq: ["$tubeType", null] },
                    { $eq: ["$tubeType", ""] },
                    { $eq: ["$tubeType", "Unlabeled Tube"] }
                  ]
                },
                { $concat: ["Unlabeled__", { $toString: "$test._id" }] },
                "$tubeType"
              ]
            }

          },
          patientInfo: { $first: "$patient" },
          tubeType: { $first: "$tubeType" },
          collectionDate: { $first: "$visitDate" },
          tubeRequirements: { $first: "$tubeRequirements" },
          tubeInfo: { $first: "$tubeInfo" },

          orders: {
            $push: {
              id: "$_id",              //patienttestID
              testId: "$test._id",
              testName: "$test.testName",
              orderDate: "$visitDate",
              sampleStatus: "$sampleStatus",
              status: "$status"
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
                              { $ifNull: ["$patientTestIds", []] },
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
            { $project: { sampleNumber: 1, patientTestIds: 1, collectionDate: 1 } }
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
                                  $in: ["$$order.id", "$$sc.patientTestIds"] // Match PatientTest._id with testIds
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
                                  $in: ["$$order.id", "$$sc.patientTestIds"]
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
          referenceId: 1,
          orders: {
            $sortArray: {
              input: "$orders",
              sortBy: { orderDate: 1 }
            }
          },
          collectionTime: { $toDate: "$_id.collectionSession" },
          tubeRequirements: 1, // ✅ Send actual requirements to frontend
          requiredTubes: {
            $map: {
              input: "$tubeRequirements",
              as: "req",
              in: {
                itemId: "$$req.itemId",
                quantity: "$$req.quantity",
                name: {
                  $let: {
                    vars: {
                      matchedTube: {
                        $arrayElemAt: [
                          {
                            $filter: {
                              input: "$tubeInfo",
                              as: "tube",
                              cond: { $eq: ["$$tube._id", "$$req.itemId"] }
                            }
                          },
                          0
                        ]
                      }
                    },
                    in: { $ifNull: ["$$matchedTube.name", "Unknown Tube"] }
                  }
                }
              }
            }
          }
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
    try {
      const { validatedPage, validatedLimit, dateRange } = this.validateInputs(
        labId,
        page,
        limit,
        { from: filters?.fromDate, to: filters?.toDate }
      );

      // STAGE 1: Build base pipeline
      const basePipeline: PipelineStage[] = [
        ...this.buildBasePipeline(labId, dateRange)
      ];

      // Apply search filter
      if (filters?.search) {
        basePipeline.push({
          $match: {
            $or: [
              { "patient.fullName": new RegExp(filters.search, 'i') },
              { "patient.patientId": new RegExp(filters.search, 'i') },
              { "patient.contactNumber": new RegExp(filters.search, 'i') },
              { "test.testName": new RegExp(filters.search, 'i') },
              { "invoice.referenceId": new RegExp(filters.search, 'i') }
            ]
          }
        });
      }

      // STAGE 2: Get total SAMPLES count (for metrics)
      const samplesCountPipeline = [...basePipeline, { $count: "totalSamples" }];
      const samplesCountResult = await this.patientTestModel.aggregate(samplesCountPipeline);
      const totalSamples = samplesCountResult[0]?.totalSamples || 0;

      // STAGE 3: Get total PATIENTS count (for pagination)
      const patientsCountPipeline = [
        ...basePipeline,
        {
          $group: {
            _id: "$patient._id"
          }
        },
        { $count: "totalPatients" }
      ];
      const patientsCountResult = await this.patientTestModel.aggregate(patientsCountPipeline);
      const totalPatients = patientsCountResult[0]?.totalPatients || 0;

      // STAGE 4: Get paginated patient IDs
      const patientIdsPipeline = [
        ...basePipeline,
        {
          $group: {
            _id: "$patient._id"
          }
        },
        { $sort: { _id: 1 } } as const,
        { $skip: (validatedPage - 1) * validatedLimit },
        { $limit: validatedLimit }
      ];
      const patientIdsResult = await this.patientTestModel.aggregate(patientIdsPipeline);
      const patientIds = patientIdsResult.map(p => p._id);

      // STAGE 5: If no patients, return empty
      if (patientIds.length === 0) {
        return {
          data: [],
          totalPages: Math.ceil(totalPatients / validatedLimit), // ✅ Patient-based pages
          totalSamples, // ✅ 13 samples (for metrics)
          totalPatients, // ✅ 3 patients (for pagination)
          totalCollected: 0,
          currentPage: validatedPage
        };
      }

      // STAGE 6: Get full grouped data for paginated patients
      const dataPipeline = [
        ...basePipeline,
        {
          $match: {
            "patient._id": { $in: patientIds }
          }
        },
        ...this.getGroupingStage()
      ];
      const data = await this.patientTestModel.aggregate(dataPipeline);

      // Step 6b: Fetch invoices separately for these paginated patients
      const invoices = await this.invoiceModel.find({
        patientId: { $in: patientIds },
        labId: new Types.ObjectId(labId)
      }
      ).select({ patientId: 1, referenceId: 1 });
      const invoiceMap = new Map();
      invoices.forEach(inv => invoiceMap.set(inv.patientId.toString(), inv.referenceId));

      // Merge invoice referenceId into aggregated patient data
      const finalData = data.map(patient => ({
        ...patient,
        referenceId: invoiceMap.get(patient.patientMongoId.toString()) || null
      }));

      // STAGE 7: Get collected SAMPLES count
      const collectedPipeline = [
        ...basePipeline,
        { $match: { "sampleStatus": "collected" } },
        { $count: "collected" }
      ];
      const collectedResult = await this.patientTestModel.aggregate(collectedPipeline);
      const totalCollected = collectedResult[0]?.collected || 0;

      return {
        data: finalData,
        totalPages: Math.ceil(totalPatients / validatedLimit), // ✅ 3/10 = 1 page
        totalSamples, // (for metrics card)
        totalPatients, // patients 
        totalCollected, // ✅ Collected samples count
        currentPage: validatedPage
      };
    } catch (error) {
      this.logger.error('Failed to fetch pending patients', error);
      throw new BadRequestException('Failed to fetch patient data');
    }
  }

  //------------SampleCollection LabActiveStock Fetch---------------
  async getSampleInventoryForTests(labId: string, testIds: string[]) {
    if (!Types.ObjectId.isValid(labId)) {
      throw new BadRequestException('Invalid labId');
    }

    const testObjectIds = testIds
      .filter(id => Types.ObjectId.isValid(id))
      .map(id => new Types.ObjectId(id));

    if (testObjectIds.length === 0) {
      throw new BadRequestException('No valid testIds provided');
    }

    const tests = await this.labTestModel.find({
      _id: { $in: testObjectIds },
      labId: new Types.ObjectId(labId),   // 🔐 TENANT ENFORCEMENT
      isActive: true                      // optional but recommended
    }).lean();

    if (!tests.length) {
      throw new BadRequestException('No tests found for this lab');
    }

    if (!tests || tests.length === 0)
      throw new BadRequestException("No tests found");

    const tubeQuantities: { [itemId: string]: number } = {};
    tests.forEach(test => {
      (test.requiredInventory || [])
        .filter(i => i.phase === "sample-collection")
        .forEach(i => {
          const id = i.itemId.toString();
          tubeQuantities[id] = Math.max(tubeQuantities[id] || 0, i.quantity || 1);
        });
    });

    const requiredTubes = Object.entries(tubeQuantities).map(([itemId, quantity]) => ({
      itemId,
      quantity
    }));

    // 2. Get real-time available stock for ALL relevant items/batches
    // (Centralized optimized: use LabActiveStockService aggregation method)


    // This returns: [{ itemId, name, unit, batches: [{ batchId, batchNo, available, expiry }] }]
    const allStock = await this.labActiveStockService.getGroupedAvailableStock(labId);
    //this.logger.debug('Stock data', { allStock });

    // 3. Filter out only required items
    const requiredItemIds = requiredTubes.map(x => x.itemId);
    const filtered = allStock.filter(item => requiredItemIds.includes(item.itemId.toString()));

    // 4. Attach 'required' field per item for frontend
    for (const item of filtered) {
      const req = requiredTubes.find(r => r.itemId === item.itemId.toString());
      item.required = req?.quantity || 1;
      // Optionally: sort batches by expiry, available, whatever
      item.batches = (item.batches || []).filter(b => (b.available ?? 0) > 0);
    }


    // 5. Done — return to FE
    return filtered;
  }




  //------------Test Perform LabActiveStock Fetch---------------

  async getTestPerformInventoryForTests(labId: string, testIds: string[]) {
    // 1. Get all relevant test records (with requiredInventory)
    const tests = await this.labTestModel.find({
      _id: { $in: testIds.map(id => new Types.ObjectId(id)) },
      labId: new Types.ObjectId(labId),
      isActive: true
    }).lean();
    if (!tests?.length) throw new BadRequestException("No tests found");

    // 2. Figure out required items and their quantities for "test-perform" phase
    const performQuantities: { [itemId: string]: number } = {};
    tests.forEach(test => {
      (test.requiredInventory || [])
        .filter(i => i.phase === "test-perform")
        .forEach(i => {
          const id = i.itemId.toString();
          performQuantities[id] = Math.max(performQuantities[id] || 0, i.quantity || 1);
        });
    });

    // 3. Get all grouped available stock (your service)
    const allStock = await this.labActiveStockService.getGroupedAvailableStock(labId);

    // 4. **Filter and reshape to only items needed for this test-perform**
    const requiredItems = Object.entries(performQuantities).map(([itemId, quantity]) => ({
      itemId,
      quantity
    }));

    const output: any[] = [];

    requiredItems.forEach(({ itemId, quantity }) => {
      // Find this item in grouped stock
      const stock = allStock.find(s => s.itemId.toString() === itemId);
      if (!stock) return;

      // Filter batches: only those with available > 0 or availableSlots > 0 (for kits)
      const batches = (stock.batches || []).filter(b =>
        (b.available && b.available > 0)
      ).map(b => ({
        ...b,
        issuanceId: b.issuanceId,
        required: quantity,  // how many required for UI context
        name: stock.name,
        type: stock.type,
        itemId: stock.itemId,
        unit: b.unit,

      }));

      // Flatten (each batch will be a separate selection row)
      output.push(...batches);
    });

    return output;
  }

  //------------------------------------------ SampleCollection------------------------------------

  async validateStockAvailability(labId: string, consumptions: ConsumptionInputDto[]) {
    // 1. First validate all inputs have required fields
    consumptions.forEach(cons => {
      if (!cons.itemId || !cons.batchId) {
        throw new BadRequestException(
          `Missing required fields in consumption: itemId and batchId are required`
        );
      }
    });

    // 2. Pre-fetch all items in single query for better performance
    const itemIds = consumptions.map(c => new Types.ObjectId(c.itemId));
    const items = await this.inventoryItemModel.find({
      _id: { $in: itemIds },
      labId: new Types.ObjectId(labId)
    })
      .select('name code type category')
      .lean();
    const itemMap = new Map(items.map(item => [item._id.toString(), item]));

    const stockPromises = consumptions.map(async (cons) => {
      const item = itemMap.get(cons.itemId);
      const type = String(item?.type || '').toLowerCase();

      // 3. Enhanced quantity calculation with validation
      let required = 0;
      const quantity = Number(cons.quantity ?? 0);
      const volumeConsumed = Number((cons as any).volumeConsumed ?? 0);
      const testsUsed = Number((cons as any).testsUsed ?? 0);

      if (type.includes('reagent')) {
        if (volumeConsumed > 0 && quantity > 0) {
          throw new BadRequestException(
            `For reagent ${item?.name}, use either volumeConsumed (ml) OR quantity, not both`
          );
        }
        required = volumeConsumed > 0 ? volumeConsumed : quantity;
      }
      else if (type.includes('kit')) {
        const unitStr = (cons.unit || "").toLowerCase();
        if (unitStr === "test" || unitStr === "slot") {
          required = quantity;        // Slot-wise, direct count
        } else if (unitStr === "kit") {
          const testsPerKit = Number((cons as any).size ?? 1);
          required = quantity * testsPerKit; // Full kit consume
        } else {
          required = quantity; // Fallback
        }
      }

      else {
        if (volumeConsumed > 0 || testsUsed > 0) {
          throw new BadRequestException(
            `For ${item?.name}, only quantity should be provided`
          );
        }
        required = quantity;
      }

      // 4. Get available stock with additional validation
      const available = await this.labActiveStockService.getAvailableStock(
        labId,
        cons.batchId,
        cons.itemId,
        cons.issuanceId,
      );

      if (isNaN(available)) {
        throw new InternalServerErrorException(
          `Invalid available quantity returned for item ${item?.name}`
        );
      }

      return {
        required,
        available,
        itemId: cons.itemId,
        batchId: cons.batchId,
        itemName: item?.name || 'Unknown Item',
        itemType: type,
        unit: type.includes('reagent') ? 'ml' :
          type.includes('kit') ? 'tests' : 'units'
      };
    });

    const results = await Promise.all(stockPromises);

    // 5. Enhanced insufficient stock reporting
    const insufficient = results.filter(r => r.available < r.required);
    if (insufficient.length > 0) {
      const errorDetails = insufficient.map(item =>
        `${item.itemName} (Need: ${item.required} ${item.unit}, Available: ${item.available})`
      ).join(', ');

      throw new BadRequestException(
        `Insufficient stock for: ${errorDetails}`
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
        patientTestIds: dto.patientTestIds.map(id => new Types.ObjectId(id)),
        testIds: dto.testIds.map(id => new Types.ObjectId(id)),
        collectionDate: new Date(dto.collectionDate),
        collectionTime: dto.collectionTime,
        collectionSpot: dto.collectionSpot,
        sampleType: dto.sampleType,
        sampleNumber: dto.sampleNumber,
        collectedBy: new Types.ObjectId(dto.collectedBy),
        notes: dto.notes || '',
        stockConsumptions: [],
      });

      // 3. Create consumptions if validation passed
      if (dto.consumptions && Array.isArray(dto.consumptions)) {
        for (const cons of dto.consumptions) {
          // Find the specific issuance to consume from (FIFO)

          const issue_Check = cons.issuanceId
            ? { _id: new Types.ObjectId(cons.issuanceId), labId: new Types.ObjectId(labId), status: 'approved', deleted: { $ne: true } }
            : {
              labId: new Types.ObjectId(labId),
              batchId: new Types.ObjectId(cons.batchId),
              itemId: new Types.ObjectId(cons.itemId),
              status: 'approved',
              deleted: { $ne: true },
              //available: { $gt: 0 }
            };
          const issuance = await this.stockIssueModel
            .findOne(issue_Check)
            .sort(cons.issuanceId ? undefined : { createdAt: 1 });

          if (!issuance) {
            throw new BadRequestException(`No available stock found for item ${cons.itemId} and batch ${cons.batchId}`);
          }
          const stockConsumption = await this.stockConsumptionModel.create({
            labId: new Types.ObjectId(labId),
            batchId: new Types.ObjectId(cons.batchId),
            itemId: new Types.ObjectId(cons.itemId),
            issuanceId: (issuance?._id as Types.ObjectId) || undefined,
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
          // Update available quantity in the issuance
          await this.stockIssueModel.findByIdAndUpdate(
            { _id: issuance._id, labId: new Types.ObjectId(labId) },
            { $inc: { available: -cons.quantity } }
          );
        }
      }

      // 4. Update patientTest sampleStatus
      const patientTests = await this.patientTestModel.find({
        test: { $in: dto.testIds.map(id => new Types.ObjectId(id)) },
        patient: new Types.ObjectId(dto.patient),
        lab: new Types.ObjectId(labId)
      }).select("_id");

      const patientTestIds = patientTests.map(pt => pt._id);
      //console.log('patientTestIds', patientTestIds);

      await this.patientTestModel.updateMany(
        {
          _id: { $in: dto.patientTestIds.map(id => new Types.ObjectId(id)) },
          lab: new Types.ObjectId(labId)
        },
        { $set: { sampleStatus: "collected", sampleNumber: dto.sampleNumber } }
      );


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
    // console.log("Labid", labId);
    if (dto.consumptions?.length) {
      await this.validateStockAvailability(labId, dto.consumptions);
    }

    for (const item of dto.consumptions ?? []) {
      // Get the inventory item to check if it's a reagent
      const inventoryItem = await this.inventoryItemModel.findOne({
        _id: item.itemId,
        labId,
      }).lean();
      const type = String(inventoryItem?.type || '').toLowerCase();
      let unit = String(item.unit || '').trim().toLowerCase();
      if (unit === 'tests') unit = 'test';                   // 🔹 normalize 'tests' -> 'test' once
      const isKit = type === 'kit';
      const isTestUnit = unit === 'test';

      // coerce to numbers (string "1" → 1)
      const qty = Number(item.quantity ?? 0);
      const testsUsed = Number((item as any).testsUsed ?? (item as any).volumeConsumed ?? 0);

      let quantity = qty;         // containers (kits/vials/pieces)
      let volumeConsumed = 0;     // base units (tests/ml)
      if (type === 'reagent' || unit === 'ml') {
        // ml consume → base-unit
        volumeConsumed = qty;
        quantity = 0;
        unit = 'ml';
      } else if (isKit || unit === 'kit' || isTestUnit) {
        // KIT handling
        const slots = testsUsed > 0 ? testsUsed : (isTestUnit ? qty : 0); // if unit is 'test', qty means slots
        if (slots > 0) {
          // partial kit: sirf tests minus
          quantity = 0;
          volumeConsumed = slots;   // here "volumeConsumed" = testsUsed (base-unit for kits)
          unit = 'test';
        } else {
          // full container decrement is NOT allowed at test-perform (avoid nuking full kit)
          if (unit === 'kit' && qty > 0) {
            throw new BadRequestException('Per test perform, consume kit as slots (unit "test"), not full kit.');
          }
          // full kit: quantity as provided (1,2...), tests ko na chhedo
          else { volumeConsumed = 0; }
        }
      }

      // guard: dono fields ek sath na aa jayen
      if ((isKit || type === 'reagent') && quantity > 0 && volumeConsumed > 0) {
        throw new BadRequestException('Use either quantity (full container) OR volumeConsumed (tests/ml).');
      }

      // Find the specific issuance to consume from (FIFO)
      const issuance = await this.stockIssueModel.findOne(
        item.issuanceId
          ? { _id: new Types.ObjectId(item.issuanceId), labId: new Types.ObjectId(labId), status: 'approved', deleted: { $ne: true } }
          : {
            labId: new Types.ObjectId(labId),
            batchId: new Types.ObjectId(item.batchId),
            itemId: new Types.ObjectId(item.itemId),
            status: 'approved',
            deleted: { $ne: true },
          }
      ).sort(item.issuanceId ? undefined : { createdAt: 1 }).lean();

      if (!issuance) {
        throw new BadRequestException(`No available stock found for item ${item.itemId} and batch ${item.batchId}`);
      }
      // sanitize
      if (unit === 'test') volumeConsumed = Math.floor(Math.max(0, volumeConsumed));
      if (unit === 'ml') volumeConsumed = Math.max(0, volumeConsumed);
      quantity = Math.floor(Math.max(0, quantity));
      if (quantity <= 0 && volumeConsumed <= 0) continue;

      //-----Fetch Patient Name
      const foundPatientTest = item.patientTestId
        ? await this.patientTestModel.findOne({
          _id: item.patientTestId,
          lab: new Types.ObjectId(labId),
        }).lean()
        : null;
      const patientId = foundPatientTest?.patient?.toString?.() || undefined;




      // ---- Write consumption row ----
      const consumptionData: ConsumptionData = {
        labId: new Types.ObjectId(labId),
        testId: new Types.ObjectId(item.testId),
        itemId: new Types.ObjectId(item.itemId),
        batchId: new Types.ObjectId(issuance.batchId),
        issuanceId: (issuance?._id as Types.ObjectId) || undefined,
        quantity,                  // containers (rarely used at perform)
        unit,                      // keep the user-provided / normalized unit
        phase: 'test-perform',
        consumedBy: new Types.ObjectId(user._id),
        consumptionDate: new Date(),
        batchNo: item.batchNo || '',
        ...(volumeConsumed > 0 ? { volumeConsumed } : {}),
        ...(patientId ? { patientId: new Types.ObjectId(patientId) } : {}),
      };

      // Create Data in Consumption Table
      await this.stockConsumptionModel.create(consumptionData);
    }
    if (dto.consumptions?.length) {
      const patientTestId = new Types.ObjectId(dto.consumptions[0].patientTestId);
      const found = await this.patientTestModel.findOne({ _id: patientTestId });


      const patientTest_status = await this.patientTestModel.findOneAndUpdate(
        {
          _id: patientTestId, // Query by the patient-specific test ID
          lab: new Types.ObjectId(labId),
          //sampleStatus: 'collected' // Optional: only update if sample is collected
        },
        { $set: { status: "in-progress" } },
        { new: true }
      ); this.logger.verbose('Patient test status updated', { patientTest_status });
    }

    return { success: true };
  }


  //---------------------- Quick Stock Consumption (Issued to patient, Broken by Techician)
  async quickConsume(dto: CreateStockConsumptionDto, user: any) {
    const labId = user.labId;

    // 1. Batch fetch karo (ensure batch exists)
    const batch = await this.stockIssueModel.findOne(
      dto.issuanceId
        ? { _id: new Types.ObjectId(dto.issuanceId), labId: new Types.ObjectId(labId), status: 'approved', deleted: { $ne: true } }
        : {
          labId: new Types.ObjectId(labId),
          batchId: new Types.ObjectId(dto.batchId),
          itemId: new Types.ObjectId(dto.itemId),
          status: 'approved',
          deleted: { $ne: true },
        }
    ).sort(dto.issuanceId ? undefined : { createdAt: 1 });


    if (!batch) throw new BadRequestException("Batch not found for quick consume");

    // 2. Get inventory item for type logic
    const inventoryItem = await this.inventoryItemModel.findOne({ _id: dto.itemId, labId }).lean();
    const type = String(inventoryItem?.type || '').toLowerCase();
    let unit = String(batch.unit || '').trim().toLowerCase();
    if (unit === 'tests') unit = 'test';
    const isKit = type === 'kit';
    const isTestUnit = unit === 'test';

    // Prepare quantities
    const qty = Number(dto.quantity ?? 0);

    let quantity = qty;
    let volumeConsumed = 0;

    if (type === 'reagent' || unit === 'ml') {
      // REAGENT ya VIAL: ml consume karo
      volumeConsumed = qty;
      quantity = 0;
      unit = 'ml';
    } else if (isKit || unit === 'kit' || isTestUnit) {
      if (isTestUnit) {
        // For kits (slots), quantity → volumeConsumed (test slots)
        quantity = 0;
        volumeConsumed = qty;
        unit = 'test';
      } else if (unit === 'kit' && qty > 0) {
        // If trying to minus full kit (should not allow on quick-consume)
        throw new BadRequestException('Per test perform, consume kit as slots (unit "test"), not full kit.');
      }
    }
    // Guard: dono na aa jayein
    if ((isKit || type === 'reagent') && quantity > 0 && volumeConsumed > 0) {
      throw new BadRequestException('Use either quantity (full container) OR volumeConsumed (tests/ml).');
    }

    // 3. Record consumption
    const consumption = await this.stockConsumptionModel.create({
      labId: batch.labId,
      batchId: batch.batchId,
      itemId: batch.itemId,
      issuanceId: batch._id,
      quantity,
      volumeConsumed,
      unit,
      phase: dto.phase || "quick-consume",
      consumedBy: user._id,
      reason: dto.reason,
      consumptionDate: new Date(),
    });

    return consumption;
  }






  async getSampleCollections(labId: string) {
    return this.sampleCollectionModel.find({ labId: new Types.ObjectId(labId) })
      .populate('stockConsumptions')
      .lean();
  }

}
