import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Doctor, DoctorDocument } from './schemas/doctor.schema';
import { DoctorCommission, DoctorCommissionDocument } from './schemas/doctor-commission.schema';
import { DoctorCommissionPayment, DoctorCommissionPaymentDocument } from './schemas/doctor-commission-payment.schema';
import { CreateDoctorDto } from './dto/create-doctor.dto';
import { PatientTest, PatientTestDocument } from '@modules/laboratories/patient-tests/schemas/patient-test.schema';
import { AddDoctorPaymentDto } from './dto/add-doctor-payment.dto';

@Injectable()
export class DoctorsService {
  constructor(
    @InjectModel(Doctor.name)
    private readonly doctorModel: Model<DoctorDocument>,

    @InjectModel(DoctorCommission.name)
    private readonly doctorCommissionModel: Model<DoctorCommissionDocument>,

    @InjectModel(DoctorCommissionPayment.name)
    private readonly doctorPaymentModel: Model<DoctorCommissionPaymentDocument>,

    @InjectModel(PatientTest.name)
    private readonly patientTestModel: Model<PatientTestDocument>,
  ) { }

  private normalizeName(name: string): string {
    return name.trim().toLowerCase().replace(/\s+/g, ' ');
  }

  async create(createDoctorDto: CreateDoctorDto, user: any): Promise<Doctor> {
    createDoctorDto.normalizedFullName = this.normalizeName(createDoctorDto.doctorName);

    const doctorExists = await this.doctorModel.findOne({
      labId: new Types.ObjectId(user.labId),
      mobile_number: createDoctorDto.mobile_number,
      normalizedFullName: createDoctorDto.normalizedFullName,
    });

    if (doctorExists) {
      throw new BadRequestException('A doctor with the same name and contact already exists.');
    }

    const count = await this.doctorModel.countDocuments({ labId: new Types.ObjectId(user.labId) });
    const padded = (count + 1).toString().padStart(3, '0');
    const doctorId = `${user.labShortCode}-DR-${padded}`;

    return this.doctorModel.create({
      ...createDoctorDto,
      doctorId,
      labId: new Types.ObjectId(user.labId),
      labShortCode: user.labShortCode,
      commission: createDoctorDto.commission || 0,
      totalReferrals: 0,
      totalCommissionEarned: 0,
      totalCommissionPaid: 0,
    });
  }

  async findAll(user: any, startDate?: string, endDate?: string) {
    const labId = new Types.ObjectId(user.labId);

    const dateMatch: any = {};
    if (startDate && endDate) {
      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      dateMatch.visitDate = { $gte: start, $lte: end };
    }

    const doctors = await this.doctorModel.aggregate([
      { $match: { labId } },

      // Get old referrals count and legacy commission sums from internal arrays (Filtered by date)
      {
        $addFields: {
          filteredPatients: {
            $filter: {
              input: { $ifNull: ["$patients", []] },
              as: "p",
              cond: {
                $and: [
                  ...(startDate && endDate ? [
                    { $gte: ["$$p.visitDate", dateMatch.visitDate.$gte] },
                    { $lte: ["$$p.visitDate", dateMatch.visitDate.$lte] }
                  ] : [true])
                ]
              }
            }
          },
          filteredPayments: {
            $filter: {
              input: { $ifNull: ["$payments", []] },
              as: "payment",
              cond: {
                $and: [
                  ...(startDate && endDate ? [
                    { $gte: ["$$payment.date", dateMatch.visitDate.$gte] },
                    { $lte: ["$$payment.date", dateMatch.visitDate.$lte] }
                  ] : [true])
                ]
              }
            }
          }
        }
      },
      {
        $addFields: {
          oldReferralsCount: { $size: "$filteredPatients" },
          oldPaymentsTotal: {
            $reduce: {
              input: "$filteredPayments",
              initialValue: 0,
              in: { $add: ["$$value", "$$this.amount"] }
            }
          },
          oldCommissionFromDoc: {
            $reduce: {
              input: "$filteredPatients",
              initialValue: 0,
              in: { $add: ["$$value", { $ifNull: ["$$this.commissionEarned", 0] }] }
            }
          }
        }
      },

      // Lookup new referrals with date filter
      {
        $lookup: {
          from: "doctorcommissions",
          let: { doctorId: "$_id", doctorCommission: "$commission" },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ["$doctorId", "$$doctorId"] },
                labId,
                ...(startDate && endDate ? { date: dateMatch.visitDate } : {})
              }
            },
            {
              $group: {
                _id: null,
                count: { $sum: 1 },
                totalEarned: { $sum: "$commissionAmount" }
              }
            }
          ],
          as: "newReferrals"
        }
      },

      // Lookup new payments with date filter
      {
        $lookup: {
          from: "doctorcommissionpayments",
          let: { doctorId: "$_id", doctorCommission: "$commission" },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ["$doctorId", "$$doctorId"] },
                labId,
                status: "paid",
                ...(startDate && endDate ? { paymentDate: dateMatch.visitDate } : {})
              }
            },
            {
              $group: {
                _id: null,
                totalPaid: { $sum: "$amount" }
              }
            }
          ],
          as: "newPayments"
        }
      },

      // Calculate totals
      {
        $addFields: {
          newReferralsCount: {
            $ifNull: [{ $arrayElemAt: ["$newReferrals.count", 0] }, 0]
          },
          newCommissionEarned: {
            $ifNull: [{ $arrayElemAt: ["$newReferrals.totalEarned", 0] }, 0]
          },
          newCommissionPaid: {
            $ifNull: [{ $arrayElemAt: ["$newPayments.totalPaid", 0] }, 0]
          }
        }
      },

      // Calculate old commission earned (from patient tests)
      {
        $lookup: {
          from: "patienttests",
          let: { doctorId: "$_id", doctorCommission: "$commission" },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ["$referredDoctorId", "$$doctorId"] },
                lab: labId,
                ...(startDate && endDate ? { visitDate: dateMatch.visitDate } : {})
              }
            },
            {
              $group: {
                _id: null,
                totalOldEarned: {
                  $sum: {
                    $divide: [
                      { $multiply: ["$price", { $ifNull: ["$$doctorCommission", 0] }] },
                      100
                    ]
                  }
                }
              }
            }
          ],
          as: "oldEarned"
        }
      },

      // Final calculations
      {
        $addFields: {
          oldCommissionInLookup: {
            $ifNull: [{ $arrayElemAt: ["$oldEarned.totalOldEarned", 0] }, 0]
          },
          totalReferrals: { $add: ["$oldReferralsCount", "$newReferralsCount"] },
          totalCommissionEarned: {
            $add: [
              "$oldCommissionFromDoc",
              { $ifNull: [{ $arrayElemAt: ["$oldEarned.totalOldEarned", 0] }, 0] },
              "$newCommissionEarned"
            ]
          },
          totalCommissionPaid: {
            $add: ["$oldPaymentsTotal", "$newCommissionPaid"]
          }
        }
      },

      // Calculate pending amount
      {
        $addFields: {
          pendingAmount: {
            $max: [
              { $subtract: ["$totalCommissionEarned", "$totalCommissionPaid"] },
              0
            ]
          }
        }
      },

      // Clean up
      {
        $project: {
          oldReferralsCount: 0,
          oldPaymentsTotal: 0,
          newReferrals: 0,
          newPayments: 0,
          newReferralsCount: 0,
          newCommissionEarned: 0,
          newCommissionPaid: 0,
          oldEarned: 0,
          oldCommissionEarned: 0
        }
      }
    ]);

    return doctors;
  }

  async findOne(id: string, user: any, startDate?: string, endDate?: string) {
    const labId = new Types.ObjectId(user.labId);

    // Match by ID or custom doctorId
    const matchQuery: any = { labId };
    if (Types.ObjectId.isValid(id)) {
      matchQuery.$or = [{ _id: new Types.ObjectId(id) }, { doctorId: id }];
    } else {
      matchQuery.doctorId = id;
    }

    // Build date filter for aggregation
    const dateMatch: any = {};
    if (startDate && endDate) {
      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      dateMatch.visitDate = { $gte: start, $lte: end };
    }

    // Single aggregation pipeline
    const [doctor] = await this.doctorModel.aggregate([
      { $match: matchQuery },

      // Lookup referrals from patient tests (old system)
      {
        $lookup: {
          from: "patienttests",
          let: { doctorId: "$_id", doctorCommission: "$commission" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$referredDoctorId", "$$doctorId"] },
                    { $eq: ["$lab", labId] },
                    ...(startDate && endDate ? [
                      { $gte: ["$visitDate", dateMatch.visitDate.$gte] },
                      { $lte: ["$visitDate", dateMatch.visitDate.$lte] }
                    ] : [])
                  ]
                }
              }
            },
            {
              $lookup: {
                from: "patients",
                localField: "patient",
                foreignField: "_id",
                as: "patientInfo"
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
            { $unwind: { path: "$patientInfo", preserveNullAndEmptyArrays: true } },
            { $unwind: { path: "$testInfo", preserveNullAndEmptyArrays: true } },
            {
              $addFields: {
                commissionEarned: {
                  $divide: [
                    { $multiply: ["$price", { $ifNull: ["$$doctorCommission", 0] }] },
                    100
                  ]
                },
                patientName: { $ifNull: ["$patientInfo.fullName", "Unknown Patient"] },
                testName: { $ifNull: ["$testName", "$testInfo.testName", "Internal Test"] }
              }
            },
            {
              $project: {
                visitDate: 1,
                price: 1,
                commissionEarned: 1,
                patientName: 1,
                testName: 1
              }
            }
          ],
          as: "oldReferrals"
        }
      },

      // Lookup new referrals from DoctorCommission (Filtered by date)
      {
        $lookup: {
          from: "doctorcommissions",
          let: { doctorId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$doctorId", "$$doctorId"] },
                    { $eq: ["$labId", labId] },
                    ...(startDate && endDate ? [
                      { $gte: ["$date", dateMatch.visitDate.$gte] },
                      { $lte: ["$date", dateMatch.visitDate.$lte] }
                    ] : [])
                  ]
                }
              }
            }
          ],
          as: "newReferrals"
        }
      },

      // Lookup old payments from doctor document
      {
        $addFields: {
          oldPayments: {
            $filter: {
              input: { $ifNull: ["$payments", []] },
              as: "payment",
              cond: {
                $and: [
                  ...(startDate && endDate ? [
                    { $gte: ["$$payment.date", dateMatch.visitDate.$gte] },
                    { $lte: ["$$payment.date", dateMatch.visitDate.$lte] }
                  ] : [true])
                ]
              }
            }
          }
        }
      },

      // Lookup new payments from DoctorCommissionPayment (Filtered by date)
      {
        $lookup: {
          from: "doctorcommissionpayments",
          let: { doctorId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$doctorId", "$$doctorId"] },
                    { $eq: ["$labId", labId] },
                    { $eq: ["$status", "paid"] },
                    ...(startDate && endDate ? [
                      { $gte: ["$paymentDate", dateMatch.visitDate.$gte] },
                      { $lte: ["$paymentDate", dateMatch.visitDate.$lte] }
                    ] : [])
                  ]
                }
              }
            }
          ],
          as: "newPayments"
        }
      },

      // Map Source 1: Legacy internal array
      {
        $addFields: {
          normalizedLegacyReferrals: {
            $map: {
              input: {
                $filter: {
                  input: { $ifNull: ["$patients", []] },
                  as: "p",
                  cond: {
                    $and: [
                      ...(startDate && endDate ? [
                        { $gte: ["$$p.visitDate", dateMatch.visitDate.$gte] },
                        { $lte: ["$$p.visitDate", dateMatch.visitDate.$lte] }
                      ] : [true])
                    ]
                  }
                }
              },
              as: "p",
              in: {
                visitDate: "$$p.visitDate",
                price: { $ifNull: ["$$p.price", 0] },
                commissionEarned: { $ifNull: ["$$p.commissionEarned", 0] },
                patientName: { $ifNull: ["$$p.patientName", "Legacy Patient"] },
                testName: { $ifNull: ["$$p.testName", "Internal Record"] }
              }
            }
          }
        }
      },

      // Map Source 3: New Commissions
      {
        $addFields: {
          normalizedNewReferrals: {
            $map: {
              input: { $ifNull: ["$newReferrals", []] },
              as: "r",
              in: {
                visitDate: "$$r.date",
                price: "$$r.price",
                commissionEarned: "$$r.commissionAmount",
                patientName: "$$r.patientName",
                testName: "$$r.testName"
              }
            }
          }
        }
      },
      // Format new payments for display
      {
        $addFields: {
          normalizedNewPayments: {
            $map: {
              input: "$newPayments",
              as: "p",
              in: {
                paymentId: {
                  $ifNull: [
                    "$$p.paymentId",
                    { $concat: ["PAY-", { $substr: [{ $toString: "$$p._id" }, 18, 6] }] }
                  ]
                },
                date: "$$p.paymentDate",
                amount: "$$p.amount",
                paymentMethod: "$$p.paymentMethod",
                notes: "$$p.notes",
                type: "new"
              }
            }
          }
        }
      },

      // Combine ALL 3 sources (Normalized Legacy + Source 2 lookup + Normalized New)
      {
        $addFields: {
          allReferrals: {
            $concatArrays: [
              { $ifNull: ["$normalizedLegacyReferrals", []] },
              { $ifNull: ["$oldReferrals", []] },
              { $ifNull: ["$normalizedNewReferrals", []] }
            ]
          }
        }
      },

      // Combine all payments
      {
        $addFields: {
          allPayments: {
            $concatArrays: [
              { $ifNull: ["$oldPayments", []] },
              { $ifNull: ["$normalizedNewPayments", []] }
            ]
          }
        }
      },

      // Calculate totals
      {
        $addFields: {
          totalReferrals: { $size: { $ifNull: ["$allReferrals", []] } },

          totalCommissionEarned: {
            $reduce: {
              input: { $ifNull: ["$allReferrals", []] },
              initialValue: 0,
              in: { $add: ["$$value", { $ifNull: ["$$this.commissionEarned", 0] }] }
            }
          },

          // 👇👇👇 FIX: Calculate total paid from all payments
          totalCommissionPaid: {
            $add: [
              {
                $reduce: {
                  input: { $ifNull: ["$oldPayments", []] },
                  initialValue: 0,
                  in: { $add: ["$$value", { $ifNull: ["$$this.amount", 0] }] }
                }
              },
              {
                $reduce: {
                  input: { $ifNull: ["$normalizedNewPayments", []] },
                  initialValue: 0,
                  in: { $add: ["$$value", { $ifNull: ["$$this.amount", 0] }] }
                }
              }
            ]
          }
        }
      },

      // Calculate pending amount
      {
        $addFields: {
          pendingAmount: {
            $max: [
              { $subtract: ["$totalCommissionEarned", "$totalCommissionPaid"] },
              0
            ]
          }
        }
      },

      // Clean up - keep only what we need
      {
        $project: {
          oldReferrals: 0,
          newReferrals: 0,
          normalizedNewReferrals: 0,
          newPayments: 0,
          normalizedNewPayments: 0,
          // 👇👇👇 Keep allPayments for frontend
          // allPayments: 1  // Comment out if you want to keep it
        }
      }
    ]);

    // 👇👇👇 FIX: Remap fields for frontend compatibility
    if (doctor) {
      doctor.totalCommissionPaid = doctor.totalCommissionPaid || 0;
      doctor.patients = doctor.allReferrals || []; // Use the combined, filtered list
      doctor.payments = doctor.allPayments || [];  // Use the combined, filtered list

      // Remove intermediate aggregation fields
      delete doctor.allReferrals;
      delete doctor.allPayments;
      delete doctor.normalizedLegacyReferrals;
      delete doctor.oldReferrals;
      delete doctor.normalizedNewReferrals;
    }

    return doctor;
  }

  async deleteById(id: string, user: any): Promise<{ message: string }> {
    const result = await this.doctorModel.findOneAndDelete(
      { _id: new Types.ObjectId(id), labId: new Types.ObjectId(user.labId) },
    );
    if (!result) throw new NotFoundException('Doctor not found');
    return { message: 'Doctor deleted successfully' };
  }

  async update(id: string, updateDoctorDto: Partial<CreateDoctorDto>, user: any): Promise<Doctor> {
    if (updateDoctorDto.doctorName) {
      updateDoctorDto.normalizedFullName = this.normalizeName(updateDoctorDto.doctorName);
    }

    const updated = await this.doctorModel.findOneAndUpdate(
      { _id: new Types.ObjectId(id), labId: new Types.ObjectId(user.labId) },
      updateDoctorDto,
      { new: true },
    );

    if (!updated) throw new NotFoundException('Doctor not found');

    return updated;
  }

  // ✅ UPDATED: Add payment to BOTH old and new
  async addPayment(paymentDto: AddDoctorPaymentDto, user: any) {
    const session = await this.doctorModel.db.startSession();
    session.startTransaction();

    try {
      const { doctorId, amount, paymentMethod, notes } = paymentDto;
      const labId = new Types.ObjectId(user.labId);

      const doctor = await this.doctorModel.findOne({
        doctorId,
        labId
      }).session(session);

      if (!doctor) {
        throw new NotFoundException('Doctor not found');
      }

      // Save to OLD
      const oldPayment = {
        paymentId: new Types.ObjectId().toString(),
        testName: "Commission Payment",
        date: new Date(),
        amount,
        paymentMethod,
        notes,
      };

      //doctor.payments.push(oldPayment);
      //doctor.totalCommissionPaid = (doctor.totalCommissionPaid || 0) + amount;
      await doctor.save({ session });

      // Save to NEW
      const paymentId = `COMM-PAY-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`;

      const newPayment = new this.doctorPaymentModel({
        doctorId: doctor._id,
        labId: doctor.labId,
        paymentId,
        amount,
        paymentMethod,
        notes,
        paymentDate: new Date(),
        status: 'paid',
        paidBy: user._id ? new Types.ObjectId(user._id) : undefined
      });

      await newPayment.save({ session });

      await session.commitTransaction();

      return {
        message: 'Payment added successfully',
        paymentId: newPayment._id
      };

    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  async getDoctorReferrals(user: any, startDate?: string, endDate?: string) {
    const labId = new Types.ObjectId(user.labId);

    // Build date filter
    const dateMatch: any = {};
    if (startDate && endDate) {
      dateMatch.$gte = new Date(startDate);
      dateMatch.$lte = new Date(endDate);
    }

    // Single aggregation pipeline - 1 query only!
    const doctorStats = await this.doctorModel.aggregate([
      { $match: { labId } },

      // Lookup referrals from patient tests
      {
        $lookup: {
          from: "patienttests",
          let: { doctorId: "$_id", doctorCommission: "$commission" },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ["$referredDoctorId", "$$doctorId"] },
                lab: labId,
                ...(startDate && endDate ? { visitDate: dateMatch } : {})
              }
            },
            {
              $group: {
                _id: null,
                count: { $sum: 1 },
                totalEarned: {
                  $sum: {
                    $divide: [
                      { $multiply: ["$price", { $ifNull: ["$$doctorCommission", 0] }] },
                      100
                    ]
                  }
                }
              }
            }
          ],
          as: "oldReferrals"
        }
      },

      // Lookup new referrals
      {
        $lookup: {
          from: "doctorcommissions",
          let: { doctorId: "$_id", doctorCommission: "$commission" },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ["$doctorId", "$$doctorId"] },
                labId,
                ...(startDate && endDate ? { date: dateMatch } : {})
              }
            },
            {
              $group: {
                _id: null,
                count: { $sum: 1 },
                totalEarned: { $sum: "$commissionAmount" }
              }
            }
          ],
          as: "newReferrals"
        }
      },

      // Lookup old payments
      {
        $addFields: {
          oldPaymentsTotal: {
            $reduce: {
              input: {
                $filter: {
                  input: { $ifNull: ["$payments", []] },
                  as: "payment",
                  cond: {
                    $and: [
                      ...(startDate && endDate ? [
                        { $gte: ["$$payment.date", dateMatch.$gte] },
                        { $lte: ["$$payment.date", dateMatch.$lte] }
                      ] : [true])
                    ]
                  }
                }
              },
              initialValue: 0,
              in: { $add: ["$$value", "$$this.amount"] }
            }
          }
        }
      },

      // Lookup new payments
      {
        $lookup: {
          from: "doctorcommissionpayments",
          let: { doctorId: "$_id", doctorCommission: "$commission" },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ["$doctorId", "$$doctorId"] },
                labId,
                status: "paid",
                ...(startDate && endDate ? { paymentDate: dateMatch } : {})
              }
            },
            {
              $group: {
                _id: null,
                totalPaid: { $sum: "$amount" }
              }
            }
          ],
          as: "newPayments"
        }
      },

      // Calculate totals
      {
        $project: {
          doctorId: 1,
          doctorName: 1,
          totalReferrals: {
            $add: [
              { $ifNull: [{ $arrayElemAt: ["$oldReferrals.count", 0] }, 0] },
              { $ifNull: [{ $arrayElemAt: ["$newReferrals.count", 0] }, 0] }
            ]
          },
          totalCommissionEarned: {
            $add: [
              { $ifNull: [{ $arrayElemAt: ["$oldReferrals.totalEarned", 0] }, 0] },
              { $ifNull: [{ $arrayElemAt: ["$newReferrals.totalEarned", 0] }, 0] }
            ]
          },
          totalCommissionPaid: {
            $add: [
              "$oldPaymentsTotal",
              { $ifNull: [{ $arrayElemAt: ["$newPayments.totalPaid", 0] }, 0] }
            ]
          }
        }
      },

      // Calculate pending amount
      {
        $addFields: {
          pendingAmount: {
            $max: [
              { $subtract: ["$totalCommissionEarned", "$totalCommissionPaid"] },
              0
            ]
          }
        }
      }
    ]);

    return doctorStats;
  }
}