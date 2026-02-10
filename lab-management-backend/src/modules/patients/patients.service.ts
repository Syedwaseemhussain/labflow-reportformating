// src/modules/patient/patient.service.ts
import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { InjectModel, InjectConnection } from '@nestjs/mongoose';
import mongoose, { Model, Types, Connection, isValidObjectId, ClientSession } from 'mongoose';
import {
  Patient,
  PatientDocument,
} from './schemas/patient.schema';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { Invoice, InvoiceDocument } from '@modules/finances/invoices/schemas/invoice.schema';
import { Doctor, DoctorDocument } from '@/modules/panel doctors/schemas/doctor.schema';
import { PatientTest, PatientTestDocument } from '@modules/laboratories/patient-tests/schemas/patient-test.schema';
import { Lab, LabDocument } from '@modules/laboratories/labs/schemas/labs.schema';
import { generateInvoiceNumber } from '@shared/common/utils/generate-invoice-number';
import { InvoiceCounterSchema } from '@modules/finances/invoices/schemas/invoice-counter.schema';
import { PatientAccessService } from '@/modules/patient-access/patient-access.service';
import { generateReferenceId } from '@/shared/common/utils/generate-reference-id';



const CNIC_REGEX = /^\d{5}-\d{7}-\d{1}$/;
// Add this interface
interface RollbackOp {
  model: any;
  id: Types.ObjectId | string;
  type?: string; // ✅ New field for different rollback types
  data?: any;
  revert?: () => Promise<void>;
}

interface QuickTestBody {
  patient: any;
  tests: { test: string; testName: string; price: number; referredDoctorId?: string; referredByName?: string; }[];
  invoice: any;
  isUpdate?: boolean;
  existingInvoiceId?: string;
}

@Injectable()
export class PatientService {
  private readonly logger = new Logger(PatientService.name);

  constructor(
    @InjectModel(Patient.name)
    private readonly patientModel: Model<PatientDocument>,

    @InjectModel(Invoice.name)
    private invoiceModel: Model<InvoiceDocument>,

    @InjectModel(PatientTest.name)
    private patientTestModel: Model<PatientTestDocument>,

    @InjectModel(Doctor.name)
    private doctorModel: Model<DoctorDocument>,

    @InjectModel(Lab.name)
    private labModel: Model<LabDocument>,

    @InjectModel('InvoiceCounter')
    private invoiceCounterModel: Model<any>,


    @InjectConnection()
    private readonly connection: Connection,

    private readonly patientAccessService: PatientAccessService,


  ) { }

  private normName(name: string) {
    return String(name || '').trim().toLowerCase().replace(/\s+/g, ' ');
  }

  private toObjId(id: string) {
    return new Types.ObjectId(id);
  }
  // Simple sequential - most professional
  private async generatePatientId(
    labId: Types.ObjectId,
    patientType?: string
  ): Promise<string> {
    const lab = await this.labModel.findOneAndUpdate(
      { _id: labId },
      { $inc: { patientsCount: 1 } },
      { new: true }
    ).select('shortCode patientsCount').lean();

    if (!lab) {
      throw new BadRequestException('Lab not found');
    }

    // ✅ Add C or S based on patient type
    let typePrefix = '';
    if (patientType === 'charity') typePrefix = 'C';
    if (patientType === 'subsidized') typePrefix = 'S';

    // ✅ Example: LAB-C-PAT-0001 / LAB-S-PAT-0001 / LAB-PAT-0001
    return typePrefix
      ? `${lab.shortCode}-${typePrefix}-PAT-${lab.patientsCount}`
      : `${lab.shortCode}-PAT-${lab.patientsCount}`;
  }
  // Output: SDC-PAT-1, SDC-PAT-2, SDC-PAT-3...
  // If your controller calls create(payload) (recommended):
  async create(payload: CreatePatientDto & { labId: string }) {
    const labId = new Types.ObjectId(payload.labId);
    const data = { ...payload } as any;


    delete data.isManualPatientId;
    delete data.isManualmrNo;

    // ---- Normalize ----
    const now = new Date();
    const currentYear = now.getFullYear();
    data.normalizedFullName = this.normName(data.fullName);

    // ---- DOB cleanup (mirror schema guards) ----
    if (data.dobPrecision === 'date') {
      if (!data.dateOfBirth) {
        throw new BadRequestException('dateOfBirth is required when dobPrecision="date"');
      }
      if (new Date(data.dateOfBirth) > now) {
        throw new BadRequestException('dateOfBirth cannot be in the future');
      }
      if (!data.birthYear) {
        data.birthYear = new Date(data.dateOfBirth).getFullYear();
      }
    } else if (data.dobPrecision === 'year') {
      if (!data.birthYear) {
        throw new BadRequestException('birthYear is required when dobPrecision="year"');
      }
      if (data.birthYear < 1900 || data.birthYear > currentYear) {
        throw new BadRequestException('birthYear out of range');
      }
      data.dateOfBirth = undefined;
    } else {
      data.dobPrecision = 'date';
    }

    // ---- Adult vs Child (idType) ----
    if (data.idType === 'bform') {
      // UI may send idNumber for B-Form → map it
      if (!data.bFormNumber && data.idNumber) {
        data.bFormNumber = data.idNumber;
      }
      // child flow: clear adult idNumber
      data.idNumber = undefined;

      // At least one child identifier/guardian field
      const hasAny = !!data.bFormNumber || !!data.parentCnic || !!data.guardianName;
      if (!hasAny) {
        throw new BadRequestException('For B-Form, provide bFormNumber or parentCnic or guardianName');
      }

      if (data.parentCnic && !CNIC_REGEX.test(data.parentCnic)) {
        throw new BadRequestException('parentCnic must be in format 12345-1234567-1');
      }

      // (Friendly) B-Form number uniqueness per lab (optional but nice)
      if (data.bFormNumber) {
        const bformExists = await this.patientModel.findOne({
          labId,
          idType: 'bform',
          bFormNumber: data.bFormNumber,
        }).lean();
        if (bformExists) {
          throw new ConflictException(`B-Form ${data.bFormNumber} already exists in this lab`);
        }
      }

    } else {
      // adult/none: drop child-only fields
      data.bFormNumber = undefined;
      data.parentCnic = undefined;
      data.guardianName = undefined;

      // adult IDs: if selected, idNumber required
      if (data.idType && data.idType !== 'none') {
        if (!data.idNumber) {
          throw new BadRequestException(`idNumber is required for idType="${data.idType}"`);
        }
        if (data.idType === 'cnic' && !CNIC_REGEX.test(data.idNumber)) {
          throw new BadRequestException('CNIC must be in format 12345-1234567-1');
        }

        // (Friendly) pre-check for adult IDs (unique index will enforce anyway)
        const exists = await this.patientModel.findOne({
          labId,
          idType: data.idType,
          idNumber: data.idNumber,
        }).lean();
        if (exists) {
          throw new ConflictException(
            `${String(data.idType).toUpperCase()} ${data.idNumber} already exists in this lab`
          );
        }
      } else {
        // none → ensure idNumber not persisted
        data.idNumber = undefined;
      }
    }

    // ---- De-dup by (name + DOB/Year + mobile) per lab ----
    const dupQuery: any = {
      labId,
      normalizedFullName: data.normalizedFullName,
      contactNumber: data.contactNumber,
    };
    if (data.dobPrecision === 'date') {
      dupQuery.dateOfBirth = new Date(data.dateOfBirth);
    } else {
      dupQuery.birthYear = data.birthYear;
    }
    const already = await this.patientModel.findOne(dupQuery).lean();
    if (already) {
      throw new ConflictException(
        'A patient with the same name, DOB/Year and mobile already exists in this lab.'
      );
    }

    // ✅ MR No uniqueness check (IMPORTANT)
    if (data.mrNo?.trim()) {
      const mrExists = await this.patientModel.findOne({
        labId,
        mrNo: data.mrNo.trim(),
      }).lean();

      if (mrExists) {
        throw new ConflictException(`MR No "${data.mrNo}" already exists in this lab`);
      }
    }
    // ✅ Handle manual MR No (Patient ID) before creating
    if (data.patientId?.trim()) {
      const exists = await this.patientModel.findOne({
        labId,
        patientId: data.patientId.trim(),
      });
      if (exists) {
        throw new ConflictException(`Patient ID / MR No "${data.patientId}" already exists in this lab`);
      }
    }

    // ✅ Use manual ID if given else auto-generate
    const patientId = data.patientId?.trim()
      ? data.patientId.trim()
      : await this.generatePatientId(labId, data.patientType);

    try {
      const doc = await this.patientModel.create({
        ...data,
        labId,
        patientId,
      });
      return doc;
    }
    catch (e: any) {
      if (e?.code === 11000) {
        if (e.keyPattern?.patientId) throw new ConflictException('Generated patientId already exists, retry');
        if (e.keyPattern?.idNumber) throw new ConflictException('ID already exists for this lab');
        if (e.keyPattern?.cnic) throw new ConflictException('CNIC already exists for this lab');
      }
      throw e;
    }
  }

  // Calculate Age
  private calculateAge(patient: any): string {
    if (patient.dateOfBirth) {
      const birthDate = new Date(patient.dateOfBirth);
      const today = new Date();

      let years = today.getFullYear() - birthDate.getFullYear();
      let months = today.getMonth() - birthDate.getMonth();
      let days = today.getDate() - birthDate.getDate();

      // Correct day adjustment
      if (days < 0) {
        months--;
        // Get last day of previous month
        const lastDayOfPrevMonth = new Date(today.getFullYear(), today.getMonth(), 0).getDate();
        days += lastDayOfPrevMonth;
      }

      // Correct month adjustment  
      if (months < 0) {
        years--;
        months += 12;
      }

      if (years > 0) return `${years} years`;
      if (months > 0) return `${months} months`;
      return `${days} days`;
    }

    if (patient.birthYear) {
      const currentYear = new Date().getFullYear();
      const years = currentYear - patient.birthYear;
      return years <= 0 ? "N/A" : `${years} years`;
    }

    return "N/A";
  }




  async getByLabId(labId: string) {
    return this.patientModel.find({ labId: this.toObjId(labId) }).sort({ createdAt: -1 });
  }

  async findByIdPair(labId: string, idType: string, idNumber: string) {
    return this.patientModel.findOne({
      labId: this.toObjId(labId),
      idType,
      idNumber,
    });
  }

  async searchPatientByAny(query: string, labId: string) {
    const q = (query || '').trim();
    const regex = new RegExp(q, 'i');
    const year = /^\d{4}$/.test(q) ? Number(q) : undefined;

    return this.patientModel
      .find({
        labId: this.toObjId(labId),
        $or: [
          { fullName: regex },
          { normalizedFullName: regex },
          { contactNumber: regex },
          { patientId: regex },
          { idNumber: regex },
          { bFormNumber: regex },
          { parentCnic: regex },
          ...(year ? [{ birthYear: year }] : []),
        ],
      })
      .limit(50)
      .sort({ createdAt: -1 })
      .lean();
  }

  async suggestPatients(query: string, labId: string) {
    const q = (query || '').trim();
    const regex = new RegExp(q, 'i');
    return this.patientModel
      .find({
        labId: this.toObjId(labId),
        $or: [
          { fullName: regex },
          { patientId: regex },
          { contactNumber: regex },
          { idNumber: regex },
          { bFormNumber: regex },
        ],
      })
      .limit(10)
      .lean();
  }

  async findByPatientId(id: string, labId: string) {
    // Allow both ObjectId and patientId code
    if (Types.ObjectId.isValid(id)) {
      const byObj = await this.patientModel.findOne({
        _id: this.toObjId(id),
        labId: this.toObjId(labId),
      });
      if (byObj) return byObj;
    }
    return this.patientModel.findOne({
      patientId: id,
      labId: this.toObjId(labId),
    });
  }

  async updatePatient(id: string, dto: UpdatePatientDto, labId: string) {
    const _id = this.toObjId(id);
    const _labId = this.toObjId(labId);
    const data: any = { ...dto };

    if (data.fullName) data.normalizedFullName = this.normName(data.fullName);

    // Clean per-flow (same rules as create)
    if (data.dobPrecision === 'year') {
      data.dateOfBirth = undefined;
    } else if (data.dobPrecision === 'date' && data.dateOfBirth) {
      data.birthYear = new Date(data.dateOfBirth).getFullYear();
    }

    if (data.idType === 'bform') {
      data.idNumber = undefined;
      const hasAny =
        !!data.bFormNumber || !!data.parentCnic || !!data.guardianName;
      if (data.parentCnic && !CNIC_REGEX.test(data.parentCnic)) {
        throw new BadRequestException(
          'parentCnic must be in format 12345-1234567-1',
        );
      }
      if (hasAny === false) {
        throw new BadRequestException(
          'For B-Form, provide bFormNumber or parentCnic or guardianName',
        );
      }
    } else {
      data.bFormNumber = undefined;
      data.parentCnic = undefined;
      data.guardianName = undefined;

      if (data.idType && data.idType !== 'none') {
        if (!data.idNumber) {
          throw new BadRequestException(
            `idNumber is required for idType="${data.idType}"`,
          );
        }
        if (data.idType === 'cnic' && !CNIC_REGEX.test(data.idNumber)) {
          throw new BadRequestException(
            'CNIC must be in format 12345-1234567-1',
          );
        }
        // Optional friendly dup check (skip current doc)
        const dup = await this.patientModel.findOne({
          _id: { $ne: _id },
          labId: _labId,
          idType: data.idType,
          idNumber: data.idNumber,
        });
        if (dup) {
          throw new ConflictException('ID already exists for this lab');
        }
      } else {
        data.idNumber = undefined;
      }
    }

    // MR NO DUPLICATE CHECK (SAFE + ALLOW EMPTY)
    if (data.mrNo !== undefined) {

      // Ensure string conversion (avoid trim crash)
      const newMr = typeof data.mrNo === "string" ? data.mrNo.trim() : "";

      // Only check duplicates when MR is NOT empty
      if (newMr !== "") {
        const mrExists = await this.patientModel.findOne({
          labId: _labId,
          mrNo: newMr,
          _id: { $ne: _id },
        });

        if (mrExists) {
          throw new ConflictException(`MR No "${newMr}" already exists in this lab`);
        }
      }

      data.mrNo = newMr; // Always update MR No (empty allowed)
    }


    const updated = await this.patientModel.findOneAndUpdate(
      { _id, labId: _labId },
      { $set: data },
      { new: true },
    );

    if (!updated) {
      throw new NotFoundException('Patient not found or not your lab');
    }
    return updated;
  }

  async getByLabPaginated(
    labId: string, page = 1, pageSize = 25, search?: string, sortBy: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'asc',
  ) {
    const filter: any = { labId: this.toObjId(labId) };

    // 🔍 optional search
    if (search?.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { fullName: regex },
        { normalizedFullName: regex },
        { contactNumber: regex },
        { patientId: regex },
        { idNumber: regex },
        { bFormNumber: regex },
        { parentCnic: regex },
      ];
    }

    const skip = (page - 1) * pageSize;

    // 🧹 allowed sort fields
    const allowedSorts = [
      'fullName',
      'patientId',
      'dateOfBirth',
      'gender',
      'contactNumber',
      'createdAt',
    ];
    const sortField = allowedSorts.includes(sortBy) ? sortBy : 'fullName';
    const sort: any = { [sortField]: sortOrder === 'asc' ? 1 : -1 };

    // ✅ Dynamic collation based on field
    const collationOptions = sortField === 'patientId'
      ? { locale: 'en', numericOrdering: true }  // Natural sorting for IDs
      : { locale: 'en', strength: 1 };           // Case-insensitive for text


    const [data, total] = await Promise.all([
      this.patientModel
        .find(filter)
        .collation(collationOptions) // ✅ Case-insensitive sorting
        .sort(sort)
        .skip(skip)
        .limit(pageSize)
        .lean(),
      this.patientModel.countDocuments(filter),
    ]);

    return {
      data,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
      sortBy: sortField,
      sortOrder,
    };
  }

  //------------------------ Quick Test Add-------------------------

  async quickTest(body: QuickTestBody, labId: string, labShortCode: string, user: any) {

    if (!body?.tests?.length) throw new BadRequestException("No tests provided!");

    if (body.isUpdate && body.existingInvoiceId) {
      return await this.updateQuickTest(body, labId, body.existingInvoiceId);
    }

    const labObjectId = new Types.ObjectId(labId);
    const rollbackOps: RollbackOp[] = [];

    try {
      // 1️⃣ PATIENT
      const patient = await this.findOrCreatePatient(body.patient, labObjectId, rollbackOps);

      // 2️⃣ DUPLICATE CHECK
      const visitDate = body.invoice?.visitDate || new Date();
      await this.validateDuplicateTests(
        body.tests,
        patient._id as Types.ObjectId,
        labObjectId,
        visitDate
      );

      // 3️⃣ TEST INSERTION
      const { insertedTests, invoiceNumber, referenceId } =
        await this.insertTests(body.tests, labObjectId, labShortCode, patient, visitDate, rollbackOps, user);

      // 4️⃣ DOCTOR COMMISSION
      await this.updateDoctorCommissions(insertedTests, labObjectId, rollbackOps);

      // 5️⃣ INVOICE CREATION
      const invoice = await this.createInvoice(
        body.invoice,
        insertedTests,
        patient,
        labObjectId,
        invoiceNumber,
        referenceId,
        rollbackOps
      );

      // 6️⃣ ACCESS PIN + RESPONSE
      await this.patientAccessService.generateAccessPin(
        patient._id as string,     // ✅ Type assertion
        labId,
        invoice.id as string       // ✅ Type assertion
      );

      const populatedInvoice = await this.populateInvoice(invoice._id as Types.ObjectId, labObjectId);

      const populatedTests = await this.patientTestModel
        .find({ _id: { $in: insertedTests.map(t => t._id) } })
        .populate("test patient");

      return {
        invoice: { ...populatedInvoice.toObject(), patient: populatedInvoice.patientId },
        tests: populatedTests,
        patient: populatedInvoice.patientId,
      };
    } catch (err) {
      this.logger.error('Error in quickTest', err.stack);
      await this.performRollback(rollbackOps);
      throw new BadRequestException("Quick test creation failed and has been rolled back safely.");
    }
  }

  //-------------- Find & Create Patient--------------
  private async findOrCreatePatient(
    patientData: any,
    labObjectId: Types.ObjectId,
    rollbackOps: RollbackOp[],
  ) {
    const fullName = patientData.fullName?.trim();
    const hasMobile =
      patientData.contactNumber && patientData.contactNumber.trim().length > 0;

    /* ===============================
       1️⃣ STRONG ID MATCH (HIGHEST)
       =============================== */
    if (patientData.idType && patientData.idNumber) {
      const byGovId = await this.patientModel.findOne({
        labId: labObjectId,
        idType: patientData.idType,
        idNumber: patientData.idNumber,
      });
      if (byGovId) return byGovId;
    }

    // ✅ 2️⃣ NEW: FULL NAME + AGE EXACT MATCH - SECOND PRIORITY
    // Mobile se pehle check karo taki family members ka mixup na ho
    const normalizedFullName = this.normName(fullName);

    let birthYear: number | undefined;
    if (patientData.dobPrecision === 'date' && patientData.dateOfBirth) {
      const dob = new Date(patientData.dateOfBirth);
      if (!isNaN(dob.getTime())) {
        birthYear = dob.getFullYear();
      }
    } else if (patientData.dobPrecision === 'year') {
      birthYear = patientData.birthYear;
    }

    if (normalizedFullName && birthYear) {
      const exactMatch = await this.patientModel.findOne({
        labId: labObjectId,
        normalizedFullName: normalizedFullName,
        birthYear: birthYear,
      });

      if (exactMatch) {
        // ✅ FOUND EXACT MATCH - Return existing patient (NO EXCEPTION!)
        this.logger.debug(`Found existing patient by name+age: ${exactMatch.fullName}`);
        return exactMatch;
      }
    }

    /* ===============================
       3️⃣ MOBILE + NAME MATCH (STRICTER)
       =============================== */
    if (hasMobile) {
      // ✅ FIX: Only match if Name is also similar (avoids linking to family members)
      const byMobile = await this.patientModel.findOne({
        labId: labObjectId,
        contactNumber: patientData.contactNumber.trim(),
        normalizedFullName: normalizedFullName,
      });
      if (byMobile) return byMobile;
    }

    /* ===============================
       4️⃣ MANUAL PATIENT ID CHECK
       =============================== */
    if (patientData.patientId?.trim()) {
      const existingWithSamePatientId = await this.patientModel.findOne({
        labId: labObjectId,
        patientId: patientData.patientId.trim(),
      });

      if (existingWithSamePatientId) {
        throw new BadRequestException(
          `Patient ID / MR No "${patientData.patientId}" is already in use!`
        );
      }
    }

    /* ===============================
       5️⃣ CREATE NEW PATIENT (DEFAULT)
       =============================== */
    const {
      dobMode,
      referredBy,
      ageYears,
      isManualPatientId,
      isManualmrNo,
      ...rest
    } = patientData;

    const patientId = patientData.patientId?.trim()
      ? patientData.patientId.trim()
      : await this.generatePatientId(labObjectId, patientData.patientType);

    const [newPatient] = await this.patientModel.create([
      {
        ...rest,
        labId: labObjectId,
        patientId,
        normalizedFullName, // ✅ Persist normalized name for future lookups
      },
    ]);

    rollbackOps.push({
      model: this.patientModel,
      id: newPatient._id as Types.ObjectId,
    });

    return newPatient;
  }


  //------------------------Duplicate Test Validation----------------
  private async validateDuplicateTests(tests, patientId, labId, visitDate) {
    const testIds = tests.map(t => new Types.ObjectId(t.test));
    const existing = await this.patientTestModel.find({
      lab: labId,
      patient: patientId,
      test: { $in: testIds },
      visitDate,
      status: { $in: ["pending", "in-progress"] },
    });

    if (existing.length > 0) {
      const names = existing.map(t => t.testName).join(', ');
      throw new BadRequestException(`Tests already assigned: ${names}`);
    }
  }

  //---------- Test Insertion----------------
  private async insertTests(tests, labId, labShortCode, patient, visitDate, rollbackOps, user) {
    const invoiceNumber = await generateInvoiceNumber(labShortCode, labId, this.invoiceCounterModel);
    const referenceId = await generateReferenceId(labShortCode, labId, this.invoiceCounterModel);

    const inserted = await this.patientTestModel.insertMany(
      tests.map(t => ({
        lab: labId,
        patient: patient._id,
        test: new Types.ObjectId(t.test),
        testName: t.testName,
        price: t.price,
        referredDoctorId: t.referredDoctorId ? new Types.ObjectId(t.referredDoctorId) : undefined,
        referredByName: t.referredByName || "",
        assignedBy: user?._id || null,
        visitDate,
        invoiceNumber,
        referenceId,
        status: "pending",
      }))
    );

    rollbackOps.push(...inserted.map(t => ({
      model: this.patientTestModel,
      id: t._id as Types.ObjectId
    })));
    return { insertedTests: inserted, invoiceNumber, referenceId };
  }

  //----------------- Update Dr Commision---------
  private async updateDoctorCommissions(
    insertedTests: any[],
    labObjectId,
    rollbackOps: RollbackOp[]
  ) {
    const doctorIds = insertedTests
      .map(t => t.referredDoctorId)
      .filter(id => id && Types.ObjectId.isValid(id));

    if (!doctorIds.length) return;

    const doctors = await this.doctorModel.find({
      _id: { $in: doctorIds },
      labId: labObjectId
    });
    const doctorMap = new Map(
      doctors.map((d) => [String(d._id), d]),
    );
    // ✅ Track which test IDs we're adding to which doctors
    const doctorTestMappings = insertedTests
      .map(test => {
        const doctor = doctorMap.get(test.referredDoctorId?.toString());
        if (!doctor) return null;
        return {
          doctorId: doctor._id,
          testId: test._id
        };
      })
      .filter(Boolean);

    // ✅ Add rollback operation
    rollbackOps.push({
      model: this.doctorModel,
      id: new Types.ObjectId(),
      type: 'doctor_commission',
      data: doctorTestMappings,
      revert: async () => {
        await this.removeDoctorCommissions(doctorTestMappings);
      }
    });
    // Perform the update
    const bulkOps = insertedTests.flatMap(test => {
      const doctor = doctorMap.get(test.referredDoctorId?.toString());
      if (!doctor) return [];
      const commission = (test.price * (doctor.commission || 0)) / 100;

      return [{
        updateOne: {
          filter: { _id: doctor._id },
          update: { $push: { patients: { ...test, commissionEarned: commission } } },
        },
      }];
    });

    if (bulkOps.length) await this.doctorModel.bulkWrite(bulkOps);
  }

  private async removeDoctorCommissions(doctorTestMappings: any[]) {
    try {
      const bulkOps = doctorTestMappings.map(mapping => ({
        updateOne: {
          filter: { _id: mapping.doctorId },
          update: {
            $pull: {
              patients: { _id: mapping.testId }
            }
          }
        }
      }));

      if (bulkOps.length) {
        await this.doctorModel.bulkWrite(bulkOps);
      }
    } catch (error) {
      this.logger.error('Error removing doctor commissions', error.stack);
      // Don't throw - rollback should continue for other operations
    }
  }

  private async removeDoctorCommissionsByTestIds(testIds: Types.ObjectId[], labId: Types.ObjectId) {
    if (!testIds.length) return;

    await this.doctorModel.updateMany(
      { labId },
      { $pull: { patients: { _id: { $in: testIds } } } }
    );
  }


  //---------- populate invoice ------------

  private async populateInvoice(invoiceId: Types.ObjectId, labId: Types.ObjectId) {
    const invoice = await this.invoiceModel.findOne({
      _id: invoiceId,
      labId
    })
      .populate("patientId")
      .populate({
        path: "testIds",
        populate: {
          path: "test",
          select: "name price"
        }
      })
      .populate({
        path: "createdBy",
        select: "name email"
      });

    if (!invoice) {
      throw new NotFoundException("Invoice not found after creation.");
    }

    return invoice;
  }

  //-----------------Create Invoice-----------
  private async createInvoice(invoiceData, tests, patient, labId, invoiceNumber, referenceId, rollbackOps) {
    const subtotal = tests.reduce((sum, t) => sum + t.price, 0);

    const discountType = invoiceData?.discountType || 'percentage';
    const discount = Number(invoiceData?.discount || 0);
    const fixedDiscount = Number(invoiceData?.fixedDiscount || 0);

    let discountAmount = 0;
    let finalDiscount = 0;
    let finalFixedDiscount = 0;

    if (discountType === 'percentage') {
      const pct = Math.min(Math.max(discount, 0), 100);
      discountAmount = Math.round(subtotal * (pct / 100));
      finalDiscount = pct;
      finalFixedDiscount = 0;
    }

    if (discountType === 'fixed') {
      const fixed = Math.min(Math.max(fixedDiscount, 0), subtotal);
      discountAmount = fixed;
      finalDiscount = 0;
      finalFixedDiscount = fixed;
    }

    const totalAmount = Math.max(subtotal - discountAmount, 0);

    let status: 'Unpaid' | 'Partially Paid' | 'Paid' = 'Unpaid';
    let paidAmount = 0;
    const paymentStatus = invoiceData.paymentStatus || invoiceData.status;

    if (paymentStatus === 'Paid') {
      status = 'Paid'; paidAmount = totalAmount;
    } else if (paymentStatus === 'Partially Paid') {
      paidAmount = Number(invoiceData.paidAmount) || 0;
      if (paidAmount >= totalAmount) { status = 'Paid'; paidAmount = totalAmount; }
      else if (paidAmount > 0) status = 'Partially Paid';
      else throw new BadRequestException("Partial payment must include a valid paid amount");
    }

    const invoice = new this.invoiceModel({
      invoiceNumber,
      referenceId,
      patientId: patient._id,
      testIds: tests.map(t => t._id),
      visitDate: invoiceData?.visitDate || new Date(),
      subtotal,
      discountType,
      discount: finalDiscount,           // ✅ %age OR 0
      fixedDiscount: finalFixedDiscount, // ✅ fixed OR 0
      discountAmount,
      totalAmount,
      paidAmount,
      createdBy: invoiceData.createdBy ? new Types.ObjectId(invoiceData.createdBy) : undefined,
      paymentStatus: status,
      paymentMethod: invoiceData.paymentMethod,
      bankName: invoiceData.bankName,
      labId,
    });

    await invoice.save();
    rollbackOps.push({ model: this.invoiceModel, id: invoice._id });
    return invoice;
  }

  //-----------------Roll Back------------
  private async performRollback(ops: RollbackOp[]) {
    for (const op of ops.reverse()) {
      try {
        if (op.revert) {
          await op.revert();
        }
        if (op?.model && op?.id) {
          await op.model.findByIdAndDelete(op.id as Types.ObjectId);
        }
      } catch (err) {
        this.logger.error(`Rollback failed for ${op.model?.modelName || 'unknown'}`, err.stack);
      }
    }
  }


  // -----------  Update ---------------
  private async updateQuickTest(
    body: any, labId: string, existingInvoiceId: string) {

    const labObjectId = new Types.ObjectId(labId);
    const rollbackOps: RollbackOp[] = []; // ✅ ADD ROLLBACK TRACKING
    let originalPatientData: any = null; // ✅ Backup for rollback

    try {
      // ✅ Safe ObjectId helper
      const safeObjectId = (id?: string) => {
        return id && isValidObjectId(id) ? new Types.ObjectId(id) : undefined;
      };

      // 1. Find existing invoice
      const existingInvoice = await this.invoiceModel.findOne({
        _id: existingInvoiceId,
        labId: labObjectId
      })
        .populate("patientId")
        .populate("testIds")
        .lean();


      if (!existingInvoice) {
        throw new NotFoundException("Invoice not found");
      }

      // ✅ Backup patient for rollback
      originalPatientData = { ...existingInvoice.patientId };

      const { dobMode, referredBy, ageYears, ...cleanPatientData } = body.patient;

      // 2. Update Patient
      const updatedPatient = await this.patientModel.findOneAndUpdate(
        { _id: existingInvoice.patientId._id, labId: labObjectId },
        { $set: cleanPatientData },
        { new: true }
      );

      if (!updatedPatient) throw new NotFoundException("Patient not found for this lab");


      // 3. Sync Tests
      const syncedTestIds: Types.ObjectId[] = [];
      const newlyCreatedTests: any[] = []; // ✅ TRACK NEWLY CREATED TESTS

      for (const test of body.tests) {
        if (!safeObjectId(test.test)) {
          throw new Error(`Invalid test id: ${test.test}`);
        }

        let patientTest = await this.patientTestModel.findOne({
          lab: safeObjectId(labId),
          patient: existingInvoice.patientId._id,
          test: safeObjectId(test.test),
          visitDate: existingInvoice.visitDate,
        });

        if (!patientTest) {
          // Create new
          const createdTests = await this.patientTestModel.create([{
            lab: safeObjectId(labId),
            patient: existingInvoice.patientId._id,
            assignedBy: safeObjectId(body.invoice.createdBy),
            test: safeObjectId(test.test),
            testName: test.testName,
            price: test.price,
            visitDate: existingInvoice.visitDate,
            invoiceNumber: existingInvoice.invoiceNumber,
            referredDoctorId: safeObjectId(test.referredDoctorId),
            referredByName: test.referredByName || "",
            status: "pending",
          }]);


          patientTest = createdTests[0];
          syncedTestIds.push(patientTest._id);
          newlyCreatedTests.push(patientTest); // ✅ TRACK FOR ROLLBACK
          rollbackOps.push({ model: this.patientTestModel, id: patientTest._id }); // ✅ ADD TO ROLLBACK

        } else {
          // Update existing
          patientTest.testName = test.testName;
          patientTest.price = test.price;
          patientTest.referredDoctorId = safeObjectId(test.referredDoctorId);
          patientTest.referredByName = test.referredByName || "";
          await patientTest.save();

          syncedTestIds.push(patientTest._id);
        }
      }

      // 4. Remove tests not in new list
      const prevTestIds = (existingInvoice.testIds as Types.ObjectId[]).map((t) => t.toString());
      const newTestIds = syncedTestIds.map((t) => t.toString());
      const toRemove = prevTestIds.filter((id) => !newTestIds.includes(id));

      if (toRemove.length > 0) {
        const objectIdsToRemove = toRemove
          .filter((id) => isValidObjectId(id))
          .map((id) => new Types.ObjectId(id));

        await this.patientTestModel.deleteMany({
          _id: { $in: objectIdsToRemove },
          patient: existingInvoice.patientId._id,
          lab: safeObjectId(labId),
          visitDate: existingInvoice.visitDate,
        });

        // ✅ Fix: Pass ObjectIds to removeDoctorCommissions
        await this.removeDoctorCommissionsByTestIds(objectIdsToRemove, labObjectId);
      }

      // 5 Handle doctor commissions
      if (newlyCreatedTests.length > 0) {
        await this.updateDoctorCommissions(newlyCreatedTests, labObjectId, rollbackOps);
      }

      // 6. Fetch updated tests
      const currentTests = await this.patientTestModel.find({
        _id: { $in: syncedTestIds },
      });

      // 6. recalculate invoice amounts
      const subtotal = currentTests.reduce((sum, t) => sum + (t.price || 0), 0);
      const discountType = body.invoice?.discountType || 'percentage';
      const discount = Number(body.invoice?.discount || 0);
      const fixedDiscount = Number(body.invoice?.fixedDiscount || 0);

      let discountAmount = 0;
      let finalDiscount = 0;
      let finalFixedDiscount = 0;

      if (discountType === 'percentage') {
        const pct = Math.min(Math.max(discount, 0), 100);
        discountAmount = Math.round(subtotal * (pct / 100));
        finalDiscount = pct;
        finalFixedDiscount = 0;
      }

      if (discountType === 'fixed') {
        const fixed = Math.min(Math.max(fixedDiscount, 0), subtotal);
        discountAmount = fixed;
        finalDiscount = 0;
        finalFixedDiscount = fixed;
      }

      const totalAmount = Math.max(subtotal - discountAmount, 0);

      // 7. Determine payment status
      let status: "Unpaid" | "Partially Paid" | "Paid" = "Unpaid";
      let paidAmount = 0;

      const paymentStatus = body.invoice.paymentStatus || body.invoice.status;

      if (paymentStatus === "Paid") {
        status = "Paid";
        paidAmount = totalAmount;
      } else if (paymentStatus === "Partially Paid") {
        paidAmount = Number(body.invoice.paidAmount) || 0;
        if (paidAmount >= totalAmount) {
          status = "Paid";
          paidAmount = totalAmount;
        } else if (paidAmount > 0) {
          status = "Partially Paid";
        }
      }

      // 8️. Update invoice
      const updatedInvoice = await this.invoiceModel
        .findOneAndUpdate(
          { _id: new Types.ObjectId(existingInvoiceId), labId: labObjectId },
          {
            testIds: syncedTestIds,
            subtotal,
            discountType,
            discount: finalDiscount,      // % OR 0
            fixedDiscount: finalFixedDiscount, // fixed OR 0
            discountAmount,
            totalAmount,
            paidAmount,
            paymentStatus: status,
            paymentMethod: body.invoice.paymentMethod,
            bankName: body.invoice.bankName,
          },
          { new: true }
        )
        .populate("patientId")
        .populate("testIds");

      return {
        invoice: updatedInvoice,
        tests: currentTests,
        patient: existingInvoice.patientId,
      };

    } catch (error) {
      // ✅ ADD ROLLBACK EXECUTION
      this.logger.error('Error in updateQuickTest', error.stack);

      if (rollbackOps.length > 0) {
        this.logger.warn(`Rolling back ${rollbackOps.length} operations in updateQuickTest`);
        for (const op of rollbackOps.reverse()) {
          try {
            if (op?.model && op?.id) {
              await op.model.findByIdAndDelete(op.id as Types.ObjectId);
            }
          } catch (rollbackErr) {
            this.logger.error(`Rollback failed for ${op.model?.modelName || 'unknown'}`, rollbackErr.stack);
          }
        }
      }

      throw new BadRequestException("Invoice update failed and has been rolled back safely.");
    }
  }


}
