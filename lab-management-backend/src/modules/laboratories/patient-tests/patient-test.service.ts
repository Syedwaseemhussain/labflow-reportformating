import { Injectable, BadRequestException, NotFoundException, Type } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, PipelineStage } from 'mongoose';
import { PatientTest, PatientTestDocument } from './schemas/patient-test.schema';
import { CreatePatientTestDto } from './dto/create-patient-test.dto';
import { Doctor, DoctorDocument } from '@modules/doctors/schemas/doctor.schema';
import { TestResult, TestResultDocument } from '@modules/laboratories/test-results/schemas/test-result.schema';
import { SampleCollection, SampleCollectionDocument } from '@modules/laboratories/sample-collection/schemas/sample-collection.schema';


import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
dayjs.extend(utc);
dayjs.extend(timezone);


const LAB_TIMEZONE = 'Asia/Karachi';

export interface PatientTestWithSample extends PatientTest {
  sampleNumber?: string | null;
  _isSampleValid?: boolean | null;
}


@Injectable()
export class PatientTestService {
  constructor(
    @InjectModel(PatientTest.name)
    private readonly testModel: Model<PatientTestDocument>,

    @InjectModel(TestResult.name)
    private readonly resultModel: Model<TestResultDocument>,

    @InjectModel(Doctor.name)
    private readonly doctorModel: Model<DoctorDocument>,

    @InjectModel(SampleCollection.name)
    private readonly sampleCollectionModel: Model<SampleCollectionDocument>,

  ) { }

  private calculateCommission(price: number, commissionRate: number = 15): number {
    return (price * commissionRate) / 100;
  }

  /**
   * ✅ Create a new patient test securely under a lab
   * Lab ID is enforced via user context, not trusted from input
   */
  async create(testDto: CreatePatientTestDto, user: any): Promise<PatientTest> {
    const labId = user.labId;
    const visitDate = testDto.visitDate
      ? dayjs(testDto.visitDate).tz(LAB_TIMEZONE).startOf('day').utc().toDate()
      : dayjs().tz(LAB_TIMEZONE).startOf('day').utc().toDate();
    //const LAB_TIMEZONE = 'Asia/Karachi';
    // 🔒 Check for duplicate test
    const alreadyExists = await this.testModel.findOne({
      lab: new Types.ObjectId(labId),
      patient: new Types.ObjectId(testDto.patient),
      test: new Types.ObjectId(testDto.testId),
      status: { $in: ["pending", "in-progress"] }
    });

    if (alreadyExists) {
      throw new BadRequestException('This test is already assigned to the patient.');
    }
    let referredByName = testDto.referredByName;
    if (!referredByName && testDto.referredDoctorId) {
      // Doctor ki ID hai, naam nikaal lo backend se
      const doctor = await this.doctorModel.findById(testDto.referredDoctorId).lean();
      referredByName = doctor?.doctorName || "";
    }

    //console.log("🟩 Received DTO:", testDto);


    // ✅ Create test within lab scope
    const newTest = await this.testModel.create({
      patient: new Types.ObjectId(testDto.patient),
      test: new Types.ObjectId(testDto.testId),
      lab: new Types.ObjectId(labId),
      testName: testDto.testName,
      price: testDto.price,
      assignedBy: testDto.assignedBy ? new Types.ObjectId(testDto.assignedBy) : undefined,
      visitDate,
      referredDoctorId: testDto.referredDoctorId ? new Types.ObjectId(testDto.referredDoctorId) : undefined,
      referredByName,
      status: testDto.status ?? "pending",
      sampleStatus: testDto.sampleStatus ?? "pending",
    }); //console.log("🟩 newTest:", newTest);


    // 🔐 Validate doctor lab ownership before updating referrals
    if (testDto.referredDoctorId) {
      const doctor = await this.doctorModel.findOne({
        _id: new Types.ObjectId(testDto.referredDoctorId),
        labId: new Types.ObjectId(labId),
      });

      if (doctor) {
        const commissionEarned = this.calculateCommission(newTest.price, doctor.commission || 15);

        await this.doctorModel.findByIdAndUpdate(
          testDto.referredDoctorId,
          {
            $push: {
              patients: {
                patient: newTest.patient,
                test: newTest.test,
                visitDate: visitDate,
                commissionEarned,
              },
            },
          }
        );
      }
    }

    return newTest;
  }

  /**
   * ✅ Get tests by patient ID, scoped to current lab
   */
  async getTestsByPatient(patientId: string, labId: string): Promise<PatientTest[]> {
    return this.testModel
      .find({ patient: new Types.ObjectId(patientId), lab: new Types.ObjectId(labId) })
      .populate({ path: 'test', model: 'LabTest' })
      .populate('patient')
      .exec();
  }


  //--------------------Fetch sample Number------------------------
  async attachSampleNumbersToTests(
    patientTests: PatientTest[],
    labId: string
  ): Promise<PatientTestWithSample[]> {
    if (!patientTests?.length) return [];
    if (!Types.ObjectId.isValid(labId)) throw new BadRequestException('Invalid labId');

    const testIds = patientTests.map(pt => pt.test?.toString?.() ?? pt.test);

    console.log('>> Attaching samples:', testIds);

    const samples = await this.sampleCollectionModel.find(
      {
        testIds: { $in: testIds },
        labId: new Types.ObjectId(labId)
      },
      { sampleNumber: 1, testIds: 1 }
    ).lean();

    const sampleMap = new Map<string, string>();
    samples.forEach(sample => {
      sample.testIds.forEach(tid => {
        sampleMap.set(tid.toString(), sample.sampleNumber);
      });
    });

    return patientTests.map(pt => {
      const isCollected = pt.sampleStatus === "collected";
      const labTestId = pt.test?.toString?.() ?? pt.test;
      const sampleNumber = isCollected ? sampleMap.get(labTestId) : null;

      return {
        ...pt,
        sampleNumber,
        _isSampleValid: isCollected ? !!sampleNumber : null
      } as PatientTestWithSample;
    });

  }

  /**
   * ✅ Get tests for the current lab, filtered optionally by date
   */
  async getTestsByLab(labId: string, startDate?: string, endDate?: string): Promise<PatientTest[]> {
    try {
      const query: any = { lab: new Types.ObjectId(labId) };

      if (startDate && endDate) {
        const start = dayjs(startDate).tz(LAB_TIMEZONE).startOf('day').utc().toDate();
        const end = dayjs(endDate).tz(LAB_TIMEZONE).endOf('day').utc().toDate();

        if (!isNaN(start.getTime()) && !isNaN(end.getTime())) {
          query.visitDate = {
            $gte: start,
            $lte: end,
          };
        }
      }
      return this.testModel
        .find(query)
        .populate('test')
        .populate('patient')
        .exec();
    } catch (err) {
      console.error('❌ getTestsByLab Error:', err);
      throw new Error('Server crash in getTestsByLab');
    }
  }

  /**
   * ✅ Update test status securely under current lab
   */
  async updateStatus(id: string, status: string, labId: string, printedOnly?: boolean) {
    const pt = await this.testModel.findOne({ _id: new Types.ObjectId(id), lab: new Types.ObjectId(labId) }).populate('test');
    if (!pt) throw new NotFoundException('Patient test not found');

    const testType = (pt.test as any)?.testType?.toLowerCase() || 'pathology';

    // 🔎 Pathology: check parameter values
    if (
      testType === 'pathology' &&
      (status === 'completed' || status === 'approved')
    ) {
      const testResult = await this.resultModel.findOne({ patientTest: new Types.ObjectId(id), lab: new Types.ObjectId(labId) });
      const hasFilledParams = (testResult?.parameters || []).some(
        (p) => typeof p.value !== 'undefined' && String(p.value).trim() !== ''
      );
      if (!hasFilledParams) {
        throw new BadRequestException(
          'At least one parameter value required before completing the test.'
        );
      }
    }

    // 🖼 Radiology: check for attachments
    if (
      testType === 'radiology' &&
      (status === 'completed' || status === 'approved') &&
      !printedOnly // ✅ allow bypass if printed copy was handed over

    ) {
      const testResult = await this.resultModel.findOne({ patientTest: new Types.ObjectId(id), lab: new Types.ObjectId(labId) });
      if (!testResult?.attachments?.length) {
        throw new BadRequestException(
          'At least one scan/image required before completing the radiology test.'
        );
      }
    }

    // ✅ Update status
    return this.testModel.findOneAndUpdate(
      { _id: new Types.ObjectId(id), lab: new Types.ObjectId(labId) },
      { $set: { status } },
      { new: true }
    );
  }

  //---------------Displaying Data at Test Management tab--------------------

  async getPaginatedTestsByLab(
    labId: string,
    filters: { startDate?: string; endDate?: string; status?: string; search?: string },
    page: number = 1,
    limit: number = 20
  ) {
    if (!Types.ObjectId.isValid(labId)) throw new BadRequestException("Invalid labId");

    // Main pipeline
    const dataPipeline: PipelineStage[] = [
      // STAGE 1: Base matching
      {
        $match: {
          lab: new Types.ObjectId(labId),
          ...(filters.status && filters.status !== "all" && { status: filters.status }),
        }
      },

      // STAGE 2: Date filter
      ...(filters.startDate && filters.endDate ? [{
        $match: {
          visitDate: {
            $gte: dayjs(filters.startDate).startOf("day").toDate(),
            $lte: dayjs(filters.endDate).endOf("day").toDate()
          }
        }
      }] : []),

      // STAGE 3: Join patient
      {
        $lookup: {
          from: "patients",
          localField: "patient",
          foreignField: "_id",
          as: "patient"
        }
      },
      { $unwind: "$patient" },

      // STAGE 4: Join test
      {
        $lookup: {
          from: "labtests",
          localField: "test",
          foreignField: "_id",
          as: "test"
        }
      },
      { $unwind: "$test" },

      // STAGE 5: Search filter
      ...(filters.search ? [{
        $match: {
          $or: [
            { "patient.fullName": { $regex: filters.search, $options: "i" } },
            { "test.testName": { $regex: filters.search, $options: "i" } }
          ]
        }
      }] : []),

      // STAGE 6: Join samples - FIXED ✅
      {
        $lookup: {
          from: "samplecollections",
          let: {
            patientId: "$patient._id",
            testId: "$test._id"
          },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: [{ $toString: "$patient" }, { $toString: "$$patientId" }] }, // ✅ FIXED
                    { $in: ["$$testId", "$testIds"] }, // ✅ Test match
                    { $eq: [{ $toString: "$labId" }, { $toString: new Types.ObjectId(labId) }] } // ✅ Lab match
                  ]
                }
              }
            },
            {
              $project: {
                sampleNumber: 1,
                collectionSpot: 1,
                collectionDate: 1,
                collectionTime: 1
              }
            }
          ],
          as: "samples"
        }
      },

      // STAGE 7: Sort and paginate
      { $sort: { createdAt: -1 } },
      { $skip: (page - 1) * limit },
      { $limit: limit },

      // STAGE 8: Project final fields
      {
        $project: {
          _id: 1,
          patient: 1,
          test: 1,
          status: 1,
          createdAt: 1,
          visitDate: 1,
          sampleNumber: { $arrayElemAt: ["$samples.sampleNumber", 0] },
          collectionSpot: { $arrayElemAt: ["$samples.collectionSpot", 0] },
          collectionDate: { $arrayElemAt: ["$samples.collectionDate", 0] },
          collectionTime: { $arrayElemAt: ["$samples.collectionTime", 0] },
          sampleStatus: 1,
          _isSampleValid: {
            $and: [
              { $eq: ["$sampleStatus", "collected"] },
              { $ne: [{ $arrayElemAt: ["$samples.sampleNumber", 0] }, null] }
            ]
          }
        }
      }
    ];

    // Count pipeline (separate from data pipeline)
    const countPipeline: PipelineStage[] = [
      ...dataPipeline.slice(0, -4), // Exclude sort/skip/limit/project
      { $count: "total" }
    ];

    const [data, total] = await Promise.all([
      this.testModel.aggregate(dataPipeline).exec(),
      this.testModel.aggregate(countPipeline).exec()
    ]);

    return {
      data,
      total: total[0]?.total || 0,
      page,
      pageSize: limit
    };
  }

  /*async getPaginatedTestsByLab(
    labId: string,
    filters: { startDate, endDate, status, search },
    page, limit,
  ) {
    const query: any = {
      lab: new Types.ObjectId(labId),
    };

    if (filters.startDate && filters.endDate) {
        // Create start of day in local time
        const start = new Date(filters.startDate);
        start.setHours(0, 0, 0, 0);

        // Create end of day in local time
        const end = new Date(filters.endDate);
        end.setHours(23, 59, 59, 999);

        query.visitDate = {
          $gte: start,
          $lte: end,
        };
      }

    if (filters.status && filters.status !== "all") {
      query.status = filters.status;
    }

    // Optional: implement search
    if (filters.search) {
      query.$or = [
        { "patient.fullName": { $regex: filters.search, $options: "i" } },
        { "test.testName": { $regex: filters.search, $options: "i" } },
      ];
    }

    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.testModel
        .find(query)
        .populate("test")
        .populate("patient")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      this.testModel.countDocuments(query),
    ]);
     // 2. Attach sample numbers
      const patientTestsWithSamples = await this.attachSampleNumbersToTests(data, labId);

    return {
      data: patientTestsWithSamples,
      total,
      page,
      pageSize: limit,
    };
  }*/

}
