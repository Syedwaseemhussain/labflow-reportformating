// lab-performance-stats.service.ts
import { Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model, Types, PipelineStage } from "mongoose";
import { PatientTest, PatientTestDocument } from "@/modules/laboratories/patient-tests/schemas/patient-test.schema";
import { Invoice, InvoiceDocument } from '@modules/finances/invoices/schemas/invoice.schema';
import { LabSettings, LabSettingsDocument } from "../laboratories/lab-settings/schemas/lab-settings.schema";
import { TestResult, TestResultDocument } from "../laboratories/test-results/schemas/test-result.schema";

import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
dayjs.extend(utc);

@Injectable()
export class LabPerformanceStatsService {
    constructor(
        @InjectModel(PatientTest.name) private patientTestModel: Model<PatientTestDocument>,
        @InjectModel(Invoice.name) private readonly invoiceModel: Model<InvoiceDocument>,
        @InjectModel(LabSettings.name) private readonly labsettingsModel: Model<LabSettingsDocument>,
        @InjectModel(TestResult.name) private readonly testResultModel: Model<TestResultDocument>

    ) { }

    // Get Test Stats
    async getTestsAnalytics(startDate: string, endDate: string, labId: string, page = 1, pageSize = 10) {
        const labSettings = await this.labsettingsModel.findOne({
            labId: new Types.ObjectId(labId)
        });
        const labTimezone = labSettings?.timezone || "Asia/Karachi";

        const start = dayjs.utc(startDate).tz(labTimezone).startOf("day").toDate();
        const end = dayjs.utc(endDate).tz(labTimezone).endOf("day").toDate();
        const skip = (page - 1) * pageSize;
        const labObjId = new Types.ObjectId(labId);

        // ✅ 1. SINGLE PARALLEL EXECUTION
        const [
            pendingData,
            invoiceAggResult,
            testAnalyticsResult
        ] = await Promise.all([
            this.getPendingData(start, end, labObjId),
            this.getInvoiceAnalytics(start, end, labObjId),
            this.patientTestModel.aggregate(
                this.getTestAnalyticsPipeline(start, end, labObjId, skip, pageSize) as PipelineStage[]
            )

        ]);

        const { oldPendingCompleted, newTestsToday, oldPendingRemaining } = pendingData;
        const { invoiceStats, revenueMap } = invoiceAggResult;
        const testsResult = testAnalyticsResult[0] || {};

        // ✅ 2. OPTIMIZED POST-PROCESSING
        const stats = testsResult.stats?.[0] || {
            totalTests: 0, pendingTests: 0, inProgressTests: 0, completedTests: 0
        };

        // ✅ 3. FAST REVENUE CALCULATION (No async needed)
        const testsByType = this.calculateCategoryRevenue(
            testsResult.testsByType || [],
            revenueMap
        );

        const testDetails = this.calculateTestDetailsRevenue(
            testsResult.testDetailsPaged || [],
            revenueMap
        );

        const totalCount = testsResult.testDetailsCount?.[0]?.total || 0;
        const totalPages = Math.ceil(totalCount / pageSize) || 1;

        // ✅ 4. FAST RESPONSE
        return {
            stats: {
                totalTests: stats.totalTests,
                totalRevenue: invoiceStats.totalRevenue,
                totalCollected: invoiceStats.totalCollected,
                totalPending: invoiceStats.totalPending,
                pendingTests: stats.pendingTests,
                inProgressTests: stats.inProgressTests,
                completedTests: stats.completedTests,
                avgTestsPerDay: stats.totalTests / Math.max(1, dayjs(endDate).diff(dayjs(startDate), "day") + 1),
                completionRate: stats.totalTests > 0 ? (stats.completedTests / stats.totalTests) * 100 : 0,
                mostPopularTest: testsResult.mostPopularTest?.[0]?.testName || "",
                newTestsToday,
                oldPendingCompleted,
                oldPendingRemaining,
                totalProcessedToday: newTestsToday + oldPendingCompleted,
                avgInvoiceValue: invoiceStats.totalInvoices > 0 ? invoiceStats.totalRevenue / invoiceStats.totalInvoices : 0,
            },
            testsByType,
            testDetails,
            pagination: { total: totalCount, page: Number(page), pageSize: Number(pageSize), totalPages }
        };
    }

    // ✅ OPTIMIZED: Use countDocuments instead of aggregation
    private async getPendingData(start: Date, end: Date, labObjId: Types.ObjectId) {
        const [oldCompleted, newToday, oldRemaining] = await Promise.all([
            this.testResultModel.countDocuments({
                visitDate: { $lt: start },
                updatedAt: { $gte: start, $lte: end },
                lab: labObjId,
                status: "completed"
            }),
            this.patientTestModel.countDocuments({
                createdAt: { $gte: start, $lte: end },
                visitDate: { $gte: start, $lte: end },
                lab: labObjId
            }),
            this.patientTestModel.countDocuments({
                visitDate: { $lt: start },
                updatedAt: { $lt: start },
                lab: labObjId,
                status: "pending"
            })
        ]);

        return {
            oldPendingCompleted: oldCompleted,
            newTestsToday: newToday,
            oldPendingRemaining: oldRemaining
        };
    }

    // ✅ FIXED: Correct revenue calculation with proper grouping
    private async getInvoiceAnalytics(start: Date, end: Date, labObjId: Types.ObjectId) {
        const result = await this.invoiceModel.aggregate([
            {
                $match: {
                    createdAt: { $gte: start, $lte: end },
                    labId: labObjId,
                    paymentStatus: { $ne: "Cancelled" },
                    deleted: { $ne: true }
                }
            },
            {
                $lookup: {
                    from: "patienttests",
                    let: { testIds: "$testIds" },
                    pipeline: [
                        {
                            $match: {
                                $expr: { $in: ["$_id", "$$testIds"] },
                                status: { $ne: "cancelled" }
                            }
                        },
                        {
                            $lookup: {
                                from: "labtests",
                                localField: "test",
                                foreignField: "_id",
                                as: "testInfo"
                            }
                        },
                        { $unwind: { path: "$testInfo", preserveNullAndEmptyArrays: true } },
                        {
                            $project: {
                                _id: 1,
                                price: { $ifNull: ["$testInfo.price", 0] }
                            }
                        }
                    ],
                    as: "patientTests"
                }
            },
            {
                $addFields: {
                    // ✅ Calculate total price BEFORE unwind
                    totalTestPrice: {
                        $reduce: {
                            input: "$patientTests",
                            initialValue: 0,
                            in: { $add: ["$$value", "$$this.price"] }
                        }
                    }
                }
            },
            {
                $facet: {
                    // Invoice stats
                    invoiceStats: [
                        {
                            $group: {
                                _id: null,
                                totalRevenue: { $sum: "$totalAmount" },
                                totalCollected: { $sum: "$paidAmount" },
                                totalPending: { $sum: { $subtract: ["$totalAmount", "$paidAmount"] } },
                                totalInvoices: { $sum: 1 }
                            }
                        }
                    ],

                    // Revenue map data
                    revenueData: [
                        { $unwind: "$patientTests" },
                        {
                            $project: {
                                testId: "$patientTests._id",
                                testPrice: "$patientTests.price",
                                totalTestPrice: 1,
                                invoiceAmount: "$totalAmount",
                                testCount: { $size: "$testIds" },
                                // ✅ Calculate share with proper logic
                                revenueShare: {
                                    $cond: [
                                        { $gt: ["$totalTestPrice", 0] },
                                        {
                                            $multiply: [
                                                "$totalAmount",
                                                { $divide: ["$patientTests.price", "$totalTestPrice"] }
                                            ]
                                        },
                                        { $divide: ["$totalAmount", { $size: "$testIds" }] }
                                    ]
                                }
                            }
                        },
                        {
                            $group: {
                                _id: "$testId",
                                totalRevenue: { $sum: "$revenueShare" }
                            }
                        }
                    ]
                }
            }
        ]);

        const facetResult = result[0] || {};
        const invoiceStats = facetResult.invoiceStats?.[0] || {
            totalRevenue: 0, totalCollected: 0, totalPending: 0, totalInvoices: 0
        };

        // ✅ Build revenue map efficiently
        const revenueMap: Record<string, number> = {};
        (facetResult.revenueData || []).forEach(item => {
            revenueMap[item._id.toString()] = item.totalRevenue;
        });

        return { invoiceStats, revenueMap };
    }

    private getTestAnalyticsPipeline(start: Date, end: Date, labObjId: Types.ObjectId, skip: number, pageSize: number) {
        return [
            {
                $match: {
                    createdAt: { $gte: start, $lte: end },
                    lab: labObjId,
                    status: { $ne: "cancelled" }
                }
            },
            {
                $lookup: {
                    from: "labtests",
                    localField: "test",
                    foreignField: "_id",
                    as: "testInfo"
                }
            },
            { $unwind: { path: "$testInfo", preserveNullAndEmptyArrays: true } },
            {
                $facet: {
                    stats: [
                        {
                            $group: {
                                _id: null,
                                totalTests: { $sum: 1 },
                                pendingTests: { $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] } },
                                inProgressTests: { $sum: { $cond: [{ $eq: ["$status", "in-progress"] }, 1, 0] } },
                                completedTests: { $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] } }
                            }
                        }
                    ],
                    testsByType: [
                        {
                            $group: {
                                _id: { category: { $ifNull: ["$testInfo.testCategory", "Uncategorized"] } },
                                ids: { $push: "$_id" },
                                count: { $sum: 1 }
                            }
                        },
                        { $project: { _id: 0, name: "$_id.category", count: 1, ids: 1 } },
                        { $sort: { count: -1 } },
                        { $limit: 5 }
                    ],
                    testDetailsCount: [
                        {
                            $group: {
                                _id: {
                                    testName: "$testName",
                                    type: { $ifNull: ["$testInfo.testCategory", "Uncategorized"] }
                                }
                            }
                        },
                        { $count: "total" }
                    ],
                    testDetailsPaged: [
                        {
                            $group: {
                                _id: {
                                    testName: "$testName",
                                    type: { $ifNull: ["$testInfo.testCategory", "Uncategorized"] }
                                },
                                ids: { $push: "$_id" },
                                count: { $sum: 1 }
                            }
                        },
                        { $project: { _id: 0, testName: "$_id.testName", type: "$_id.type", count: 1, ids: 1 } },
                        { $sort: { count: -1 } },
                        { $skip: skip },
                        { $limit: pageSize }
                    ],
                    mostPopularTest: [
                        { $group: { _id: "$testName", count: { $sum: 1 } } },
                        { $sort: { count: -1 } },
                        { $limit: 1 },
                        { $project: { _id: 0, testName: "$_id" } }
                    ]
                }
            }
        ];
    }

    // ✅ FAST: Simple synchronous calculation (no await needed)
    private calculateCategoryRevenue(categories: any[], revenueMap: Record<string, number>) {
        return categories.map(category => {
            const totalRevenue = category.ids.reduce((sum, id) =>
                sum + (revenueMap[id.toString()] || 0), 0
            );
            const { ids, ...rest } = category;
            return { ...rest, revenue: totalRevenue };
        });
    }

    private calculateTestDetailsRevenue(testDetails: any[], revenueMap: Record<string, number>) {
        return testDetails.map(detail => {
            const totalRevenue = detail.ids.reduce((sum, id) =>
                sum + (revenueMap[id.toString()] || 0), 0
            );
            const avgPrice = detail.ids.length > 0 ? totalRevenue / detail.ids.length : 0;
            const { ids, ...rest } = detail;
            return { ...rest, revenue: totalRevenue, avgPrice };
        });
    }


    // ---------------------------------------------end of analytical stats-----------------------------------------------------------------------------------------------

    //Get ReferenceID stats
    async getReferenceStats(labId: string, startDate: string, endDate: string, page = 1, limit = 20) {
        const labSettings = await this.labsettingsModel.findOne({ labId: new Types.ObjectId(labId) });
        const labTimezone = labSettings?.timezone || "Asia/Karachi";

        const matchStage: any = {
            labId: new Types.ObjectId(labId),
            deleted: { $ne: true },
        };

        if (startDate && endDate) {
            const start = dayjs.utc(startDate).tz(labTimezone).startOf('day').toDate();
            const end = dayjs.utc(endDate).tz(labTimezone).endOf('day').toDate();

            matchStage.createdAt = {
                $gte: start,
                $lte: end,
            };
        }

        // ✅ 1. OPTIMIZED: Single pipeline for stats
        const statsPipeline: PipelineStage[] = [
            { $match: matchStage },
            {
                $lookup: {
                    from: "patienttests",
                    localField: "testIds",
                    foreignField: "_id",
                    as: "patientTests",
                },
            },
            {
                $project: {
                    patientId: 1,
                    totalTestsInInvoice: { $size: "$testIds" }, // ✅ Invoice level total
                    activeTestsCount: {
                        $size: {
                            $filter: {
                                input: "$patientTests",
                                as: "pt",
                                cond: { $ne: ["$$pt.status", "cancelled"] }
                            }
                        }
                    },
                    cancelledTestsCount: {
                        $size: {
                            $filter: {
                                input: "$patientTests",
                                as: "pt",
                                cond: { $eq: ["$$pt.status", "cancelled"] }
                            }
                        }
                    }
                }
            },
            {
                $group: {
                    _id: null,
                    totalInvoices: { $sum: 1 },
                    totalActiveTests: { $sum: "$activeTestsCount" },
                    totalCancelledTests: { $sum: "$cancelledTestsCount" },
                    totalTests: { $sum: "$totalTestsInInvoice" }, // ✅ Correct total
                    uniquePatients: { $addToSet: "$patientId" }
                }
            },
            {
                $project: {
                    _id: 0,
                    totalInvoices: 1,
                    totalTests: 1,
                    totalActiveTests: 1,
                    totalCancelledTests: 1,
                    uniquePatients: { $size: "$uniquePatients" }
                }
            }
        ];
        
        const statsResult = await this.invoiceModel.aggregate(statsPipeline);
        const overallStats = statsResult[0] || {
            totalInvoices: 0,
            totalTests: 0,
            totalActiveTests: 0,
            totalCancelledTests: 0,
            uniquePatients: 0
        };
        const activePercentage = overallStats.totalTests > 0 ?
            Math.round((overallStats.totalActiveTests / overallStats.totalTests) * 100) : 0;
        const cancelledPercentage = overallStats.totalTests > 0 ?
            Math.round((overallStats.totalCancelledTests / overallStats.totalTests) * 100) : 0;

            // ✅ 2. OPTIMIZED DATA PIPELINE with assignedBy and cancelledBy
        const dataPipeline: PipelineStage[] = [
            { $match: matchStage },
            {
                $lookup: {
                    from: "patients",
                    localField: "patientId",
                    foreignField: "_id",
                    as: "patient",
                },
            },
            { $unwind: { path: "$patient", preserveNullAndEmptyArrays: true } },
            {
                $lookup: {
                    from: "patienttests",
                    localField: "testIds",
                    foreignField: "_id",
                    as: "patientTests",
                    pipeline: [ // ✅ ADDED: Better control with pipeline
                        {
                            $lookup: {
                                from: "users",
                                localField: "assignedBy",
                                foreignField: "_id",
                                as: "assignedBy"
                            }
                        },
                        {
                            $lookup: {
                                from: "users",
                                localField: "cancelledBy",
                                foreignField: "_id",
                                as: "cancelledBy"
                            }
                        },
                        {
                            $project: {
                                testName: 1,
                                status: 1,
                                assignedBy: { $arrayElemAt: ["$assignedBy", 0] },
                                cancelledBy: { $arrayElemAt: ["$cancelledBy", 0] },
                                cancelReason: 1
                            }
                        }
                    ]
                },
            },
            {
                $addFields: {
                    cancelledTestsCount: {
                        $size: {
                            $filter: {
                                input: "$patientTests",
                                as: "pt",
                                cond: { $eq: ["$$pt.status", "cancelled"] }
                            }
                        }
                    },
                    activeTestsCount: {
                        $size: {
                            $filter: {
                                input: "$patientTests",
                                as: "pt",
                                cond: { $ne: ["$$pt.status", "cancelled"] }
                            }
                        }
                    },
                    testNames: {
                        $map: {
                            input: {
                                $filter: {
                                    input: "$patientTests",
                                    as: "pt",
                                    cond: { $ne: ["$$pt.status", "cancelled"] }
                                }
                            },
                            as: "pt",
                            in: "$$pt.testName"
                        }
                    },
                    cancelledTestNames: {
                        $map: {
                            input: {
                                $filter: {
                                    input: "$patientTests",
                                    as: "pt",
                                    cond: { $eq: ["$$pt.status", "cancelled"] }
                                }
                            },
                            as: "pt",
                            in: "$$pt.testName"
                        }
                    },
                    // ✅ ADDED: assignedBy from first active test
                    assignedBy: {
                        $arrayElemAt: [
                            {
                                $map: {
                                    input: "$patientTests",
                                    as: "pt",
                                    in: "$$pt.assignedBy"
                                }
                            },
                            0
                        ]
                    },
                    // ✅ ADDED: cancelledBy from first cancelled test  
                    cancelledBy: {
                        $arrayElemAt: [
                            {
                                $map: {
                                    input: {
                                        $filter: {
                                            input: "$patientTests",
                                            as: "pt",
                                            cond: { $eq: ["$$pt.status", "cancelled"] }
                                        }
                                    },
                                    as: "pt",
                                    in: "$$pt.cancelledBy"
                                }
                            },
                            0
                        ]
                    },

                    // Cancel reason
                    cancelReason: {
                        $first: {
                            $filter: {
                                input: "$patientTests.cancelReason",
                                as: "cr",
                                cond: { $ne: ["$$cr", null] }
                            }
                        }
                    }
                }
            },
            {
                $project: {
                    _id: 0,
                    referenceId: 1,
                    patientName: "$patient.fullName",
                    patientId: "$patient.patientId",
                    totalTests: { $size: { $ifNull: ["$testIds", []] } },
                    activeTests: "$activeTestsCount",
                    cancelledTests: "$cancelledTestsCount",
                    testNames: 1,
                    cancelledTestNames: 1,
                    totalAmount: 1,
                    paymentStatus: 1,
                    status: 1,
                    date: "$createdAt",
                    // ✅ ADDED: assignedBy and cancelledBy
                    assignedBy: 1,
                    cancelledBy: 1,
                    cancelReason: { $ifNull: ["$cancelReason", null] }
                },
            },
            { $sort: { date: -1 } },
            { $skip: (page - 1) * limit },
            { $limit: limit },
        ];

        const data = await this.invoiceModel.aggregate(dataPipeline);

        // ✅ 3. COUNT PIPELINE (same as before)
        const countPipeline: PipelineStage[] = [
            { $match: matchStage },
            { $count: "total" }
        ];

        const countResult = await this.invoiceModel.aggregate(countPipeline);
        const totalCount = countResult[0]?.total || 0;

        // ✅ 4. Progress bars
        const getSafeProgressBar = (percentage: number) => {
            const filledBars = Math.max(0, Math.min(10, Math.round(percentage / 10)));
            return '▰'.repeat(filledBars) + '▱'.repeat(10 - filledBars);
        };

        return {
            data,
            totalPages: Math.ceil(totalCount / limit),
            totalRecords: totalCount,
            progressStats: {
                totalTests: overallStats.totalTests, // ✅ Correct total
                activeTests: overallStats.totalActiveTests,
                cancelledTests: overallStats.totalCancelledTests,
                uniquePatients: overallStats.uniquePatients,
                activePercentage,
                cancelledPercentage,
                progressBars: {
                    active: getSafeProgressBar(activePercentage),
                    cancelled: getSafeProgressBar(cancelledPercentage)
                }
            }
        };
    }
}