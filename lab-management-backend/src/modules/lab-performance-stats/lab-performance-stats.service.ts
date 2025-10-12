// lab-performance-stats.service.ts
import { Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model, Types, PipelineStage } from "mongoose";
import { PatientTest, PatientTestDocument } from "@/modules/laboratories/patient-tests/schemas/patient-test.schema";
import { Invoice, InvoiceDocument } from '@modules/finances/invoices/schemas/invoice.schema';

import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
dayjs.extend(utc);

@Injectable()
export class LabPerformanceStatsService {
    constructor(
        @InjectModel(PatientTest.name) private patientTestModel: Model<PatientTestDocument>,
        @InjectModel(Invoice.name) private readonly invoiceModel: Model<InvoiceDocument>,

    ) { }

    // Get Test Stats
    async getTestsAnalytics(startDate: string, endDate: string, labId: string, page = 1, pageSize = 10) {
        const start = dayjs.utc(startDate).toDate();
        const end = dayjs.utc(endDate).toDate();

        const skip = (page - 1) * pageSize;

        const aggregation = await this.patientTestModel.aggregate([
            {
                $match: {
                    createdAt: { $gte: start, $lte: end },
                    lab: new Types.ObjectId(labId),
                },
            },
            {
                $lookup: {
                    from: "labtests",
                    localField: "test",
                    foreignField: "_id",
                    as: "testInfo",
                },
            },
            {
                $unwind: {
                    path: "$testInfo",
                    preserveNullAndEmptyArrays: true,
                },
            },
            {
                $facet: {
                    // 1️⃣ Overall stats
                    stats: [
                        {
                            $group: {
                                _id: null,
                                totalTests: { $sum: 1 },
                                totalRevenue: { $sum: { $ifNull: ["$price", 0] } },
                            },
                        },
                        {
                            $project: {
                                _id: 0,
                                totalTests: 1,
                                totalRevenue: 1,
                                avgTestsPerDay: {
                                    $divide: [
                                        "$totalTests",
                                        dayjs(endDate).diff(dayjs(startDate), "day") + 1,
                                    ],
                                },
                            },
                        },
                    ],

                    // 2️⃣ Top categories
                    testsByType: [
                        {
                            $group: {
                                _id: {
                                    category: {
                                        $ifNull: ["$testInfo.testCategory", "Uncategorized"],
                                    },
                                },
                                count: { $sum: 1 },
                                revenue: { $sum: { $ifNull: ["$price", 0] } },
                            },
                        },
                        { $sort: { revenue: -1 } },
                        { $limit: 5 },
                        {
                            $project: {
                                _id: 0,
                                name: "$_id.category",
                                count: 1,
                                revenue: 1,
                            },
                        },
                    ],

                    // 3️⃣ Total count for pagination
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
                            },
                        },
                        { $count: "total" },
                    ],

                    // 4️⃣ Paginated details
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
                                revenue: { $sum: { $ifNull: ["$price", 0] } },
                                avgPrice: { $avg: { $ifNull: ["$price", 0] } },
                            },
                        },
                        {
                            $project: {
                                _id: 0,
                                testName: "$_id.testName",
                                type: "$_id.type",
                                count: 1,
                                revenue: 1,
                                avgPrice: { $round: ["$avgPrice", 2] },
                            },
                        },
                        { $sort: { revenue: -1 } },
                        { $skip: skip },
                        { $limit: pageSize },
                    ],

                    // 5️⃣ Most popular test
                    mostPopularTest: [
                        { $group: { _id: "$testName", count: { $sum: 1 } } },
                        { $sort: { count: -1 } },
                        { $limit: 1 },
                        { $project: { _id: 0, testName: "$_id" } },
                    ],
                },
            },
        ]);

        const result = aggregation[0] || {};
        const totalCount = result.testDetailsCount?.[0]?.total || 0;
        const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

        return {
            stats: {
                ...(result.stats?.[0] || {
                    totalTests: 0,
                    totalRevenue: 0,
                    avgTestsPerDay: 0,
                }),
                mostPopularTest: result.mostPopularTest?.[0]?.testName || "",
            },
            testsByType: result.testsByType || [],
            testDetails: result.testDetailsPaged || [],
            pagination: {
                total: totalCount,
                page: Number(page),
                pageSize: Number(pageSize),
                totalPages,
            },
        };
    }

    //Get ReferenceID stats
    async getReferenceStats(
        labId: string, startDate: string, endDate: string, page = 1, limit = 20) {

        const matchStage: any = {
            labId: new Types.ObjectId(labId),
            deleted: { $ne: true },
        };

        if (startDate && endDate) {
            const start = dayjs.utc(startDate);
            const end = dayjs.utc(endDate);

            if (start.isValid() && end.isValid()) {
                matchStage.createdAt = {
                    $gte: start.toDate(),
                    $lte: end.toDate(),
                };
                // console.log('✅ Date filter applied with dayjs.utc()');
            }
        }

        // ✅ USE AGGREGATION FOR BOTH DATA AND COUNT
        const pipeline: PipelineStage[] = [
            { $match: matchStage },

            // Lookup patient
            {
                $lookup: {
                    from: "patients",
                    localField: "patientId",
                    foreignField: "_id",
                    as: "patient",
                },
            },
            { $unwind: { path: "$patient", preserveNullAndEmptyArrays: true } },

            // Lookup tests to get test names
            {
                $lookup: {
                    from: "labtests",
                    localField: "testIds",
                    foreignField: "_id",
                    as: "tests",
                },
            },

            {
                $project: {
                    _id: 0,
                    referenceId: 1,
                    patientName: "$patient.fullName",
                    patientId: "$patient.patientId",
                    totalTests: { $size: { $ifNull: ["$testIds", []] } },
                    testNames: {
                        $map: {
                            input: "$tests",
                            as: "test",
                            in: "$$test.testName"
                        }
                    },
                    totalAmount: 1,
                    date: "$createdAt",
                },
            },
            { $sort: { date: -1 } },
            { $skip: (page - 1) * limit },
            { $limit: limit },
        ];

        const data = await this.invoiceModel.aggregate(pipeline);

        // ✅ GET TOTAL COUNT USING AGGREGATION (more reliable)
        const countPipeline: PipelineStage[] = [
            { $match: matchStage },
            { $count: "total" }
        ];

        const countResult = await this.invoiceModel.aggregate(countPipeline);
        const totalCount = countResult[0]?.total || 0;

        // console.log('🔍 Data records:', data.length);
        // console.log('🔍 Total count from aggregation:', totalCount);

        return {
            data,
            totalPages: Math.ceil(totalCount / limit),
            totalRecords: totalCount,
        };
    }
}
