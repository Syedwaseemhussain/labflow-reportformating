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
        const labSettings = await this.labsettingsModel.findOne({ labId: new Types.ObjectId(labId) });
        const labTimezone = labSettings?.timezone || "Asia/Karachi";

        const start = dayjs.utc(startDate).tz(labTimezone).startOf('day').toDate();
        const end = dayjs.utc(endDate).tz(labTimezone).endOf('day').toDate();
        const skip = (page - 1) * pageSize;

        // ✅ 1. NEW: Get old pending tests completed today
        const oldPendingCompletedAgg = await this.testResultModel.aggregate([
            {
                $match: {
                    // Visit date is before today but completed today
                    visitDate: { $lt: start }, // Previous days
                    updatedAt: { $gte: start, $lte: end },  // Completed day
                    lab: new Types.ObjectId(labId),
                    status: "completed"
                }
            },
            {
                $group: {
                    _id: null,
                    oldPendingCompleted: { $sum: 1 }
                }
            }
        ]);

        // ✅ 2. NEW: Get new tests received today
        const newTestsTodayAgg = await this.patientTestModel.aggregate([
            {
                $match: {
                    // Created today AND visit date is today
                    createdAt: { $gte: start, $lte: end },
                    visitDate: { $gte: start, $lte: end },
                    lab: new Types.ObjectId(labId)
                }
            },
            {
                $group: {
                    _id: null,
                    newTestsToday: { $sum: 1 }
                }
            }
        ]);

        // ✅ 3. NEW: Get remaining old pending tests
        const oldPendingRemainingAgg = await this.patientTestModel.aggregate([
            {
                $match: {
                    // Visit date before today AND still pending/in-progress
                    visitDate: { $lt: start },
                    updatedAt: { $lt: start },
                    lab: new Types.ObjectId(labId),
                    status: { $in: ["pending"] }
                }
            },
            {
                $group: {
                    _id: null,
                    oldPendingRemaining: { $sum: 1 }
                }
            }
        ]);

        const oldPendingCompleted = oldPendingCompletedAgg[0]?.oldPendingCompleted || 0;
        const newTestsToday = newTestsTodayAgg[0]?.newTestsToday || 0;
        const oldPendingRemaining = oldPendingRemainingAgg[0]?.oldPendingRemaining || 0;

        // ✅ 4. INVOICES SE REVENUE CALCULATE KARO
        const invoiceAggregation = await this.invoiceModel.aggregate([
            {
                $match: {
                    createdAt: { $gte: start, $lte: end },
                    labId: new Types.ObjectId(labId),
                    paymentStatus: { $ne: "Cancelled" } // Only active invoices
                }
            },
            {
                $group: {
                    _id: null,
                    totalRevenue: { $sum: "$totalAmount" },
                    totalCollected: { $sum: "$paidAmount" },
                    totalPending: {
                        $sum: { $subtract: ["$totalAmount", "$paidAmount"] }
                    },
                    totalInvoices: { $sum: 1 }
                }
            }
        ]);

        const invoiceStats = invoiceAggregation[0] || {
            totalRevenue: 0,
            totalCollected: 0,
            totalPending: 0,
            totalInvoices: 0
        };

        // ✅ 5. PATIENT TESTS SE TEST COUNTS & ANALYTICS
        const testAggregation = await this.patientTestModel.aggregate([
            {
                $match: {
                    createdAt: { $gte: start, $lte: end },
                    lab: new Types.ObjectId(labId),
                    status: { $ne: "cancelled" } // Only active tests
                }
            },
            {
                $lookup: {
                    from: "labtests",
                    localField: "test",
                    foreignField: "_id",
                    as: "testInfo",
                }
            },
            {
                $unwind: {
                    path: "$testInfo",
                    preserveNullAndEmptyArrays: true,
                }
            },
            {
                $facet: {
                    // Overall test stats
                    stats: [
                        {
                            $group: {
                                _id: null,
                                totalTests: { $sum: 1 },
                                pendingTests: {
                                    $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] }
                                },
                                inProgressTests: {
                                    $sum: { $cond: [{ $eq: ["$status", "in-progress"] }, 1, 0] }
                                },
                                completedTests: {
                                    $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] }
                                },
                                totalRevenue: { $sum: { $ifNull: ["$testInfo.price", 0] } }
                            }
                        }
                    ],

                    // Top categories
                    testsByType: [
                        {
                            $group: {
                                _id: {
                                    category: {
                                        $ifNull: ["$testInfo.testCategory", "Uncategorized"],
                                    },
                                },
                                count: { $sum: 1 },
                                revenue: { $sum: { $ifNull: ["$testInfo.price", 0] } }
                            }
                        },
                        { $sort: { count: -1 } },
                        { $limit: 5 },
                        {
                            $project: {
                                _id: 0,
                                name: "$_id.category",
                                count: 1,
                                revenue: 1
                            }
                        }
                    ],

                    // Test details for pagination
                    testDetailsCount: [
                        {
                            $group: {
                                _id: {
                                    testName: "$testName",
                                    type: {
                                        $ifNull: ["$testInfo.testCategory", "Uncategorized"],
                                    },
                                },
                                count: { $sum: 1 },
                                revenue: { $sum: { $ifNull: ["$testInfo.price", 0] } }
                            }
                        },
                        { $count: "total" }
                    ],

                    testDetailsPaged: [
                        {
                            $group: {
                                _id: {
                                    testName: "$testName",
                                    type: {
                                        $ifNull: ["$testInfo.testCategory", "Uncategorized"],
                                    },
                                },
                                count: { $sum: 1 },
                                revenue: { $sum: { $ifNull: ["$testInfo.price", 0] } },
                                avgPrice: { $avg: { $ifNull: ["$testInfo.price", 0] } }
                            }
                        },
                        {
                            $project: {
                                _id: 0,
                                testName: "$_id.testName",
                                type: "$_id.type",
                                count: 1,
                                revenue: 1,
                                avgPrice: 1
                            }
                        },
                        { $sort: { count: -1 } },
                        { $skip: skip },
                        { $limit: pageSize }
                    ],

                    // Most popular test
                    mostPopularTest: [
                        {
                            $group: {
                                _id: "$testName",
                                count: { $sum: 1 },
                                revenue: { $sum: { $ifNull: ["$testInfo.price", 0] } }
                            }
                        },
                        { $sort: { count: -1 } },
                        { $limit: 1 },
                        { $project: { _id: 0, testName: "$_id", revenue: 1 } }
                    ]
                }
            }
        ]);

        const testResult = testAggregation[0] || {};
        const totalCount = testResult.testDetailsCount?.[0]?.total || 0;
        const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
        const testStats = testResult.stats?.[0] || {
            totalTests: 0, pendingTests: 0, inProgressTests: 0, completedTests: 0
        };

        // ✅ 6. COMBINE BOTH RESULTS
        return {
            stats: {
                totalTests: testStats.totalTests,
                totalRevenue: invoiceStats.totalRevenue, // ✅ ACTUAL REVENUE FROM INVOICES
                totalCollected: invoiceStats.totalCollected,
                totalPending: invoiceStats.totalPending,
                pendingTests: testStats.pendingTests,
                inProgressTests: testStats.inProgressTests,
                completedTests: testStats.completedTests,
                avgTestsPerDay: testStats.totalTests / (dayjs(endDate).diff(dayjs(startDate), "day") + 1),
                completionRate: testStats.totalTests > 0 ?
                    (testStats.completedTests / testStats.totalTests) * 100 : 0,
                mostPopularTest: testResult.mostPopularTest?.[0]?.testName || "",
                newTestsToday: newTestsToday,
                oldPendingCompleted: oldPendingCompleted,
                oldPendingRemaining: oldPendingRemaining,
                totalProcessedToday: newTestsToday + oldPendingCompleted,
            },
            testsByType: testResult.testsByType || [],
            testDetails: testResult.testDetailsPaged || [],
            pagination: {
                total: totalCount,
                page: Number(page),
                pageSize: Number(pageSize),
                totalPages,
            },
        };
    }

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
                                    input: {
                                        $filter: {
                                            input: "$patientTests",
                                            as: "pt",
                                            cond: { $ne: ["$$pt.status", "cancelled"] }
                                        }
                                    },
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