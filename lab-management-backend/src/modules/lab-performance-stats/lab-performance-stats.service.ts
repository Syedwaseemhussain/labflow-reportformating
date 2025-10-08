// lab-performance-stats.service.ts
import { Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { PatientTest, PatientTestDocument } from "@/modules/laboratories/patient-tests/schemas/patient-test.schema";
import dayjs from "dayjs";


@Injectable()
export class LabPerformanceStatsService {
    constructor(
        @InjectModel(PatientTest.name) private patientTestModel: Model<PatientTestDocument>
    ) { }

    async getTestsAnalytics(startDate: string, endDate: string) {
        const start = dayjs(startDate).startOf("day").toDate();
        const end = dayjs(endDate).endOf("day").toDate();

        const aggregation = await this.patientTestModel.aggregate([
            {
                $match: {
                    createdAt: { $gte: start, $lte: end }
                }
            },
            // Join with labtests collection to get testCategory
            {
                $lookup: {
                    from: "labtests", // labtests collection name
                    localField: "test", // patientTest.test field
                    foreignField: "_id", // labtests._id field
                    as: "testInfo"
                }
            },
            {
                $unwind: {
                    path: "$testInfo",
                    preserveNullAndEmptyArrays: true // Agar test info na mile toh bhi document include rahe
                }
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
                            }
                        },
                        {
                            $project: {
                                _id: 0,
                                totalTests: 1,
                                totalRevenue: 1,
                                avgTestsPerDay: {
                                    $divide: [
                                        "$totalTests",
                                        dayjs(endDate).diff(dayjs(startDate), "day") + 1
                                    ]
                                }
                            }
                        }
                    ],

                    // 2️⃣ Tests by category (Ab real categories milengi)
                    testsByType: [
                        {
                            $group: {
                                _id: {
                                    category: { $ifNull: ["$testInfo.testCategory", "Uncategorized"] }
                                },
                                count: { $sum: 1 },
                                revenue: { $sum: { $ifNull: ["$price", 0] } }
                            }
                        },
                        { $sort: { revenue: -1 } },
                        { $limit: 5 },
                        {
                            $project: {
                                _id: 0,
                                name: "$_id.category", // Ab yeh "Biochemistry", "Hematology" etc. hoga
                                count: 1,
                                revenue: 1
                            }
                        }
                    ],

                    // 3️⃣ Detailed test info with categories
                    testDetails: [
                        {
                            $group: {
                                _id: {
                                    testName: "$testName",
                                    type: { $ifNull: ["$testInfo.testCategory", "Uncategorized"] }
                                },
                                count: { $sum: 1 },
                                revenue: { $sum: { $ifNull: ["$price", 0] } },
                                avgPrice: { $avg: { $ifNull: ["$price", 0] } },


                            }
                        },
                        { $sort: { revenue: -1 } }, // sort by revenue descending
                        { $limit: 5 },
                        {
                            $project: {
                                _id: 0,
                                testName: "$_id.testName",
                                type: "$_id.type", // Ab real category
                                count: 1,
                                revenue: 1,
                                avgPrice: { $round: ["$avgPrice", 2] }
                            }
                        }
                    ],
                    mostPopularTest: [
                        { $group: { _id: "$testName", count: { $sum: 1 } } },
                        { $sort: { count: -1 } },
                        { $limit: 1 },
                        { $project: { _id: 0, testName: "$_id" } }
                    ]
                }
            }
        ]);

        const result = aggregation[0] || {};

        return {
            stats: {
                ...(result.stats?.[0] || { totalTests: 0, totalRevenue: 0, avgTestsPerDay: 0 }),
                mostPopularTest: result.mostPopularTest?.[0]?.testName || ""
            },
            testsByType: result.testsByType || [],
            testDetails: result.testDetails || [],
        };
    }

}
