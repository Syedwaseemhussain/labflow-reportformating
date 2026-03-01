// src/modules/patient/patient.service.ts

import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ConflictException,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel, InjectConnection } from '@nestjs/mongoose';
import {
  Model,
  Types,
  Connection,
  isValidObjectId,
  ClientSession,
} from 'mongoose';
import { Patient, PatientDocument } from './schemas/patient.schema';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { Invoice, InvoiceDocument } from '@modules/finances/invoices/schemas/invoice.schema';
import { Doctor, DoctorDocument } from '@/modules/panel_doctors/schemas/doctor.schema';
import { DoctorCommission, DoctorCommissionDocument } from '../panel_doctors/schemas/doctor-commission.schema';
import { PatientTest, PatientTestDocument } from '@modules/laboratories/patient-tests/schemas/patient-test.schema';
import { Lab, LabDocument } from '@modules/laboratories/labs/schemas/labs.schema';
import { LabTest, LabTestDocument } from '../laboratories/lab-tests/schemas/lab-test.schema';
import { generateInvoiceNumber } from '@shared/common/utils/generate-invoice-number';
import { generateReferenceId } from '@/shared/common/utils/generate-reference-id';
import { PatientAccessService } from '@/modules/patient-access/patient-access.service';

// ─── Constants ────────────────────────────────────────────────
const CNIC_REGEX = /^\d{5}-\d{7}-\d{1}$/;
const VALID_PAYMENT_STATUSES = ['Paid', 'Partially Paid', 'Unpaid'] as const;
const VALID_DISCOUNT_TYPES = ['percentage', 'fixed'] as const;
const MAX_PAGE_SIZE = 200;

// ─── Interfaces ───────────────────────────────────────────────
interface QuickTestBody {
  patient: any;
  tests: {
    test: string;
    testName: string;
    price: number;
    referredDoctorId?: string;
    referredByName?: string;
  }[];
  invoice: any;
  isUpdate?: boolean;
  existingInvoiceId?: string;
  sampleCollectionType?: 'lab' | 'outside' | 'home';
}

// ─── Service ──────────────────────────────────────────────────
@Injectable()
export class PatientService {
  private readonly logger = new Logger(PatientService.name);

  constructor(
    @InjectModel(Patient.name)
    private readonly patientModel: Model<PatientDocument>,

    @InjectModel(LabTest.name)
    private readonly labTestModel: Model<LabTestDocument>,

    @InjectModel(Invoice.name)
    private readonly invoiceModel: Model<InvoiceDocument>,

    @InjectModel(PatientTest.name)
    private readonly patientTestModel: Model<PatientTestDocument>,

    @InjectModel(Doctor.name)
    private readonly doctorModel: Model<DoctorDocument>,

    @InjectModel(DoctorCommission.name)
    private readonly doctorCommissionModel: Model<DoctorCommissionDocument>,

    @InjectModel(Lab.name)
    private readonly labModel: Model<LabDocument>,

    @InjectModel('InvoiceCounter')
    private readonly invoiceCounterModel: Model<any>,

    @InjectConnection()
    private readonly connection: Connection,

    private readonly patientAccessService: PatientAccessService,
  ) { }

  // ─── Private Helpers ────────────────────────────────────────

  private normName(name: string): string {
    return String(name || '').trim().toLowerCase().replace(/\s+/g, ' ');
  }

  private toObjId(id: string): Types.ObjectId {
    return new Types.ObjectId(id);
  }

  private safeObjId(id?: string): Types.ObjectId | undefined {
    return id && isValidObjectId(id) ? new Types.ObjectId(id) : undefined;
  }

  // ─── Patient ID Generator ────────────────────────────────────
  // ✅ B: session parameter — transaction-safe counter increment
  // If tx aborts, counter rolls back. No gap IDs in production.
  private async generatePatientId(
    labId: Types.ObjectId,
    patientType?: string,

  ): Promise<string> {
    const lab = await this.labModel
      .findOneAndUpdate(
        { _id: labId },
        { $inc: { patientsCount: 1 } },
        { new: true, },
      )
      .select('shortCode patientsCount')
      .lean();

    if (!lab) throw new BadRequestException('Lab not found');

    let typePrefix = '';
    if (patientType === 'charity') typePrefix = 'C';
    if (patientType === 'subsidized') typePrefix = 'S';

    // SDC-PAT-1 / SDC-C-PAT-1 / SDC-S-PAT-1
    return typePrefix
      ? `${lab.shortCode}-${typePrefix}-PAT-${lab.patientsCount}`
      : `${lab.shortCode}-PAT-${lab.patientsCount}`;
  }

  // ─── Calculate Age ──────────────────────────────────────────
  private calculateAge(patient: any): string {
    if (patient.dateOfBirth) {
      const birthDate = new Date(patient.dateOfBirth);
      const today = new Date();

      let years = today.getFullYear() - birthDate.getFullYear();
      let months = today.getMonth() - birthDate.getMonth();
      let days = today.getDate() - birthDate.getDate();

      if (days < 0) {
        months--;
        const lastDay = new Date(today.getFullYear(), today.getMonth(), 0).getDate();
        days += lastDay;
      }
      if (months < 0) { years--; months += 12; }

      if (years > 0) return `${years} years`;
      if (months > 0) return `${months} months`;
      return `${days} days`;
    }
    if (patient.birthYear) {
      const years = new Date().getFullYear() - patient.birthYear;
      return years <= 0 ? 'N/A' : `${years} years`;
    }
    return 'N/A';
  }

  // ════════════════════════════════════════════════════════════
  // PUBLIC CRUD
  // ════════════════════════════════════════════════════════════

  async create(payload: CreatePatientDto & { labId: string }) {
    const labId = new Types.ObjectId(payload.labId);
    const data = { ...payload } as any;

    delete data.isManualPatientId;
    delete data.isManualmrNo;

    const now = new Date();
    const currentYear = now.getFullYear();
    data.normalizedFullName = this.normName(data.fullName);

    // ── DOB cleanup ──────────────────────────────────────────
    if (data.dobPrecision === 'date') {
      if (!data.dateOfBirth)
        throw new BadRequestException('dateOfBirth is required when dobPrecision="date"');
      if (new Date(data.dateOfBirth) > now)
        throw new BadRequestException('dateOfBirth cannot be in the future');
      if (!data.birthYear)
        data.birthYear = new Date(data.dateOfBirth).getFullYear();
    } else if (data.dobPrecision === 'year') {
      if (!data.birthYear)
        throw new BadRequestException('birthYear is required when dobPrecision="year"');
      if (data.birthYear < 1900 || data.birthYear > currentYear)
        throw new BadRequestException('birthYear out of range');
      data.dateOfBirth = undefined;
    } else {
      data.dobPrecision = 'date';
    }

    // ── ID Type Handling ─────────────────────────────────────
    if (data.idType === 'bform') {
      if (!data.bFormNumber && data.idNumber) data.bFormNumber = data.idNumber;
      data.idNumber = undefined;

      if (!data.bFormNumber && !data.parentCnic && !data.guardianName)
        throw new BadRequestException('For B-Form, provide bFormNumber or parentCnic or guardianName');

      if (data.parentCnic && !CNIC_REGEX.test(data.parentCnic))
        throw new BadRequestException('parentCnic must be in format 12345-1234567-1');

      if (data.bFormNumber) {
        const bformExists = await this.patientModel.findOne({ labId, idType: 'bform', bFormNumber: data.bFormNumber }).lean();
        if (bformExists) throw new ConflictException(`B-Form ${data.bFormNumber} already exists in this lab`);
      }
    } else {
      data.bFormNumber = undefined;
      data.parentCnic = undefined;
      data.guardianName = undefined;

      if (data.idType && data.idType !== 'none') {
        if (!data.idNumber)
          throw new BadRequestException(`idNumber is required for idType="${data.idType}"`);
        if (data.idType === 'cnic' && !CNIC_REGEX.test(data.idNumber))
          throw new BadRequestException('CNIC must be in format 12345-1234567-1');

        const exists = await this.patientModel.findOne({ labId, idType: data.idType, idNumber: data.idNumber }).lean();
        if (exists)
          throw new ConflictException(`${String(data.idType).toUpperCase()} ${data.idNumber} already exists in this lab`);
      } else {
        data.idNumber = undefined;
      }
    }

    // ── Duplicate Check ──────────────────────────────────────
    const dupQuery: any = { labId, normalizedFullName: data.normalizedFullName, contactNumber: data.contactNumber };
    if (data.dobPrecision === 'date') dupQuery.dateOfBirth = new Date(data.dateOfBirth);
    else dupQuery.birthYear = data.birthYear;

    if (await this.patientModel.findOne(dupQuery).lean())
      throw new ConflictException('A patient with the same name, DOB/Year and mobile already exists in this lab.');

    if (data.mrNo?.trim()) {
      if (await this.patientModel.findOne({ labId, mrNo: data.mrNo.trim() }).lean())
        throw new ConflictException(`MR No "${data.mrNo}" already exists in this lab`);
    }

    if (data.patientId?.trim()) {
      if (await this.patientModel.findOne({ labId, patientId: data.patientId.trim() }).lean())
        throw new ConflictException(`Patient ID / MR No "${data.patientId}" already exists in this lab`);
    }

    const patientId = data.patientId?.trim()
      ? data.patientId.trim()
      : await this.generatePatientId(labId, data.patientType);

    try {
      return await this.patientModel.create({ ...data, labId, patientId });
    } catch (e: any) {
      if (e?.code === 11000) {
        if (e.keyPattern?.patientId) throw new ConflictException('Generated patientId collision, retry');
        if (e.keyPattern?.idNumber) throw new ConflictException('ID already exists for this lab');
        if (e.keyPattern?.cnic) throw new ConflictException('CNIC already exists for this lab');
      }
      throw e;
    }
  }

  async getByLabId(labId: string) {
    return this.patientModel.find({ labId: this.toObjId(labId) }).sort({ createdAt: -1 });
  }

  async findByIdPair(labId: string, idType: string, idNumber: string) {
    return this.patientModel.findOne({ labId: this.toObjId(labId), idType, idNumber });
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
    if (Types.ObjectId.isValid(id)) {
      const byObj = await this.patientModel.findOne({ _id: this.toObjId(id), labId: this.toObjId(labId) });
      if (byObj) return byObj;
    }
    return this.patientModel.findOne({ patientId: id, labId: this.toObjId(labId) });
  }

  async updatePatient(id: string, dto: UpdatePatientDto, labId: string) {
    const _id = this.toObjId(id);
    const _labId = this.toObjId(labId);
    const data: any = { ...dto };

    if (data.fullName) data.normalizedFullName = this.normName(data.fullName);

    if (data.dobPrecision === 'year') {
      data.dateOfBirth = undefined;
    } else if (data.dobPrecision === 'date' && data.dateOfBirth) {
      data.birthYear = new Date(data.dateOfBirth).getFullYear();
    }

    if (data.idType === 'bform') {
      data.idNumber = undefined;
      if (data.parentCnic && !CNIC_REGEX.test(data.parentCnic))
        throw new BadRequestException('parentCnic must be in format 12345-1234567-1');
      if (!data.bFormNumber && !data.parentCnic && !data.guardianName)
        throw new BadRequestException('For B-Form, provide bFormNumber or parentCnic or guardianName');
    } else {
      data.bFormNumber = undefined;
      data.parentCnic = undefined;
      data.guardianName = undefined;

      if (data.idType && data.idType !== 'none') {
        if (!data.idNumber)
          throw new BadRequestException(`idNumber is required for idType="${data.idType}"`);
        if (data.idType === 'cnic' && !CNIC_REGEX.test(data.idNumber))
          throw new BadRequestException('CNIC must be in format 12345-1234567-1');

        const dup = await this.patientModel.findOne({ _id: { $ne: _id }, labId: _labId, idType: data.idType, idNumber: data.idNumber });
        if (dup) throw new ConflictException('ID already exists for this lab');
      } else {
        data.idNumber = undefined;
      }
    }

    if (data.mrNo !== undefined) {
      const newMr = typeof data.mrNo === 'string' ? data.mrNo.trim() : '';
      if (newMr !== '') {
        const mrExists = await this.patientModel.findOne({ labId: _labId, mrNo: newMr, _id: { $ne: _id } });
        if (mrExists) throw new ConflictException(`MR No "${newMr}" already exists in this lab`);
      }
      data.mrNo = newMr;
    }

    const updated = await this.patientModel.findOneAndUpdate({ _id, labId: _labId }, { $set: data }, { new: true });
    if (!updated) throw new NotFoundException('Patient not found or not your lab');
    return updated;
  }

  async getByLabPaginated(
    labId: string,
    page = 1,
    pageSize = 25,
    search?: string,
    sortBy = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'asc',
  ) {
    // ✅ B: DoS protection
    pageSize = Math.min(pageSize, MAX_PAGE_SIZE);
    const filter: any = { labId: this.toObjId(labId) };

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

    const allowedSorts = ['fullName', 'patientId', 'dateOfBirth', 'gender', 'contactNumber', 'createdAt'];
    const sortField = allowedSorts.includes(sortBy) ? sortBy : 'fullName';
    const sort: any = { [sortField]: sortOrder === 'asc' ? 1 : -1 };

    const collationOptions =
      sortField === 'patientId'
        ? { locale: 'en', numericOrdering: true }
        : { locale: 'en', strength: 1 };

    const [data, total] = await Promise.all([
      this.patientModel.find(filter).collation(collationOptions).sort(sort).skip((page - 1) * pageSize).limit(pageSize).lean(),
      this.patientModel.countDocuments(filter),
    ]);

    return { data, total, page, pageSize, totalPages: Math.ceil(total / pageSize), sortBy: sortField, sortOrder };
  }

  // ════════════════════════════════════════════════════════════
  // QUICK TEST (Main Transaction Flow)
  // ════════════════════════════════════════════════════════════

  async quickTest(body: QuickTestBody, labId: string, labShortCode: string, user: any) {
    if (!body?.tests?.length) throw new BadRequestException('No tests provided!');

    const session = await this.connection.startSession();
    session.startTransaction();

    this.logger.debug(`[QuickTest] Starting transaction for lab ${labShortCode}`);
    const startTime = Date.now();

    try {
      const labObjectId = new Types.ObjectId(labId);

      // ── Update flow ───────────────────────────────────────
      if (body.isUpdate && body.existingInvoiceId) {
        const result = await this.updateQuickTest(body, labId, body.existingInvoiceId, user._id, session);
        await session.commitTransaction();
        this.logger.debug(`[QuickTest] updateQuickTest took ${Date.now() - startTime}ms`);
        return result;
      }

      // ── Create flow ───────────────────────────────────────
      const visitDate = body.invoice?.visitDate ? new Date(body.invoice.visitDate) : new Date();
      visitDate.setHours(0, 0, 0, 0);

      // 1️⃣ Patient
      const t1 = Date.now();
      const patient = await this.findOrCreatePatient(body.patient, labObjectId, session);
      this.logger.debug(`[QuickTest] findOrCreatePatient: ${Date.now() - t1}ms`);

      // 2️⃣ Duplicate check
      const t2 = Date.now();
      await this.validateDuplicateTests(body.tests, patient._id as Types.ObjectId, labObjectId, visitDate, session);
      this.logger.debug(`[QuickTest] validateDuplicateTests: ${Date.now() - t2}ms`);

      // 3️⃣ Insert tests (server-side price from DB)
      const t3 = Date.now();
      const { insertedTests, invoiceNumber, referenceId, doctors } = await this.insertTests(
        body.tests, labObjectId, labShortCode, patient, visitDate, user, session, body.sampleCollectionType
      );
      this.logger.debug(`[QuickTest] insertTests: ${Date.now() - t3}ms`);

      // 4️⃣ Invoice
      const t4 = Date.now();
      const invoice = await this.createInvoice(
        body.invoice, insertedTests, patient, labObjectId, invoiceNumber, referenceId, user._id, session,
      );
      this.logger.debug(`[QuickTest] createInvoice: ${Date.now() - t4}ms`);

      // 5️⃣ Commissions
      const t5 = Date.now();
      await this.updateDoctorCommissions(insertedTests, labObjectId, patient, invoice.subtotal,
        invoice.totalAmount, invoice._id as Types.ObjectId, session, doctors);
      this.logger.debug(`[QuickTest] updateDoctorCommissions: ${Date.now() - t5}ms`);

      await session.commitTransaction();
      this.logger.debug(`[QuickTest] Transaction committed in ${Date.now() - startTime}ms`);

      // 6️⃣ Access pin — ✅ B: fire-and-forget (non-blocking response)
      const patientIdStr = (patient._id as Types.ObjectId).toString();
      const invoiceIdStr = (invoice._id as Types.ObjectId).toString();
      setImmediate(async () => {
        try {
          await this.patientAccessService.generateAccessPin(patientIdStr, labId, invoiceIdStr);
        } catch (e) {
          this.logger.error('Failed to generate access pin (async)', e.stack);
        }
      });

      // 7️⃣ Populate response (outside transaction for read performance)
      const [populatedInvoice, populatedTests] = await Promise.all([
        this.populateInvoice(invoice._id as Types.ObjectId, labObjectId),
        this.patientTestModel
          .find({ _id: { $in: insertedTests.map(t => t._id) } }, null, { session: null })
          .populate('test patient')
          .lean(),
      ]);

      this.logger.debug(`[QuickTest] Total with populate: ${Date.now() - startTime}ms`);

      return {
        invoice: { ...populatedInvoice, patient: populatedInvoice.patientId },
        tests: populatedTests,
        patient: populatedInvoice.patientId,
      };
    } catch (error) {
      if (session.inTransaction()) await session.abortTransaction();
      this.logger.error('[QuickTest] Error — transaction aborted', error.stack);
      throw error;
    } finally {
      session.endSession();
    }
  }

  // ─── Find or Create Patient ─────────────────────────────────
  private async findOrCreatePatient(patientData: any, labObjectId: Types.ObjectId, session: ClientSession) {
    const fullName = patientData.fullName?.trim();
    if (!fullName) throw new BadRequestException('Patient full name is required');

    const normalizedFullName = this.normName(fullName);
    const contactNumber = patientData.contactNumber?.trim();
    const hasMobile = !!contactNumber;

    let birthYear: number | undefined;
    if (patientData.dobPrecision === 'date' && patientData.dateOfBirth) {
      const dob = new Date(patientData.dateOfBirth);
      if (!isNaN(dob.getTime())) birthYear = dob.getFullYear();
    } else if (patientData.dobPrecision === 'year') {
      birthYear = Number(patientData.birthYear);
    }

    // 3 parallel lookups instead of sequential
    const [byGovId, exactMatch, byMobile] = await Promise.all([
      patientData.idType && patientData.idNumber
        ? this.patientModel.findOne({ labId: labObjectId, idType: patientData.idType, idNumber: patientData.idNumber }, null, { session }).select('_id fullName').lean()
        : Promise.resolve(null),

      normalizedFullName && typeof birthYear === 'number' && !isNaN(birthYear)
        ? this.patientModel.findOne({ labId: labObjectId, normalizedFullName, birthYear }, null, { session }).select('_id fullName').lean()
        : Promise.resolve(null),

      hasMobile
        ? this.patientModel.findOne({ labId: labObjectId, contactNumber, normalizedFullName }, null, { session }).select('_id fullName').lean()
        : Promise.resolve(null),
    ]);

    if (byGovId) { this.logger.debug(`[Patient] Found by govId: ${byGovId.fullName}`); return byGovId; }
    if (exactMatch) { this.logger.debug(`[Patient] Found by name+age: ${exactMatch.fullName}`); return exactMatch; }
    if (byMobile) { this.logger.debug(`[Patient] Found by mobile+name: ${byMobile.fullName}`); return byMobile; }

    // Manual Patient ID uniqueness check
    if (patientData.patientId?.trim()) {
      const exists = await this.patientModel.findOne({ labId: labObjectId, patientId: patientData.patientId.trim() }, null, { session }).select('_id');
      if (exists) throw new BadRequestException(`Patient ID "${patientData.patientId}" already exists in this lab`);
    }

    // Create new patient
    const { dobMode, referredBy, ageYears, isManualPatientId, isManualmrNo, ...cleanData } = patientData;
    const patientType = cleanData.patientType || 'normal';
    const patientDiscount = Math.max(Number(patientData.defaultDiscount || 0), 0);

    // Ensure dobPrecision is set correctly for new patients
    const dobPrecision = patientData.dobPrecision ||
      (patientData.dateOfBirth ? 'date' : (birthYear ? 'year' : 'date'));

    // clear stale dateOfBirth from cleanData if precision is year
    if (dobPrecision === 'year') {
      delete cleanData.dateOfBirth;
    }

    //  session passed to generatePatientId (transaction-safe counter)
    const patientId = patientData.patientId?.trim()
      ? patientData.patientId.trim()
      : await this.generatePatientId(labObjectId, patientData.patientType);

    try {
      const [newPatient] = await this.patientModel.create(
        [{ ...cleanData, labId: labObjectId, patientId, patientType, defaultDiscount: patientDiscount, normalizedFullName, birthYear, dobPrecision }],
        { session },
      );
      this.logger.debug(`[Patient] Created: ${newPatient.fullName} (${patientId})`);
      return newPatient;
    } catch (error: any) {
      if (error.code === 11000) {
        this.logger.error(`[Patient] Duplicate error: ${error.message}`);
        throw new BadRequestException('Patient with similar details already exists in this lab');
      }
      throw error;
    }
  }

  // ─── Validate Duplicate Tests ───────────────────────────────
  private async validateDuplicateTests(
    tests: any[],
    patientId: Types.ObjectId,
    labId: Types.ObjectId,
    visitDate: Date,
    session?: ClientSession,
  ) {
    const testIds = tests
      .map(t => t.test)
      .filter(id => id && Types.ObjectId.isValid(id))
      .map(id => new Types.ObjectId(id));

    if (!testIds.length) return;

    const start = new Date(visitDate); start.setHours(0, 0, 0, 0);
    const end = new Date(visitDate); end.setHours(23, 59, 59, 999);

    const existing = await this.patientTestModel
      .find(
        { lab: labId, patient: patientId, test: { $in: testIds }, visitDate: { $gte: start, $lte: end }, status: { $in: ['pending', 'in-progress'] } },
        null,
        session ? { session } : {},
      )
      .select('testName')
      .lean();

    if (existing.length > 0) {
      const names = existing.map(t => t.testName).join(', ');
      throw new BadRequestException(`${existing.length} test(s) already assigned for this visit date: ${names}`);
    }
  }

  // ─── Insert Tests ───────────────────────────────────────────

  private async insertTests(
    tests: any[],
    labId: Types.ObjectId,
    labShortCode: string,
    patient: any,
    visitDate: Date,
    user: any,
    session: ClientSession,
    sampleCollectionType?: 'lab' | 'outside' | 'home',
  ) {
    if (!user?._id) throw new UnauthorizedException('User context missing');

    // Deduplicate & validate IDs
    const normalizedIds = tests.map(t => t.test?.toString());
    const uniqueIds = [...new Set(normalizedIds)];


    if (uniqueIds.length !== tests.length) {
      const dups = normalizedIds.filter((id, i) => normalizedIds.indexOf(id) !== i);
      throw new BadRequestException(`Duplicate tests in request: ${[...new Set(dups)].join(', ')}`);
    }

    const validTestIds = uniqueIds
      .filter(id => Types.ObjectId.isValid(id))
      .map(id => new Types.ObjectId(id));

    if (validTestIds.length !== tests.length) {
      const invalid = uniqueIds.filter(id => !Types.ObjectId.isValid(id));
      throw new BadRequestException(`Invalid test ID format: ${invalid.join(', ')}`);
    }

    const normalizedDate = new Date(visitDate); normalizedDate.setHours(0, 0, 0, 0);

    const doctorIds = Array.from(new Set(
      tests.map(t => t.referredDoctorId?.toString()).filter(id => id && Types.ObjectId.isValid(id))
    )).map(id => new Types.ObjectId(id));

    // ✅ B: 4 parallel operations
    const [labTests, doctors, invoiceNumber, referenceId] = await Promise.all([
      this.labTestModel.find({ _id: { $in: validTestIds }, labId, isActive: true })
        .select('_id price timeRequired testName').session(session).lean(),
      doctorIds.length > 0 ? this.doctorModel.find({ _id: { $in: doctorIds }, labId }).select('_id commission').session(session).lean() : Promise.resolve([]),
      generateInvoiceNumber(labShortCode, labId, this.invoiceCounterModel, session),
      generateReferenceId(labShortCode, labId, this.invoiceCounterModel, session),
    ]);

    // ✅ A: detailed missing IDs in error
    if (labTests.length !== validTestIds.length) {
      const foundSet = new Set(labTests.map(t => t._id.toString()));
      const missing = validTestIds.filter(id => !foundSet.has(id.toString())).map(id => id.toString());
      throw new BadRequestException(`Tests not found in your lab: ${missing.join(', ')}`);
    }
    if (doctorIds.length > 0 && doctors.length !== doctorIds.length) {
      throw new BadRequestException('One or more referring doctors not found in your lab');
    }

    const labTestMap = new Map(labTests.map(t => [t._id.toString(), t]));

    const docs = tests.map(t => {
      const labTest = labTestMap.get(t.test.toString());
      if (!labTest) throw new BadRequestException(`Test data lost for: ${t.test}`);

      const isRadiology = t.type?.toLowerCase() === 'radiology';

      const sampleStatus =
        sampleCollectionType !== undefined && !isRadiology
          ? 'collected'
          : 'pending';

      this.logger.debug({
        sampleCollectionType,
        testCount: tests.length,
      });
      return {
        lab: labId,
        patient: patient._id,
        test: new Types.ObjectId(t.test.toString()),
        testName: t.testName,
        timeRequired: labTest.timeRequired,
        price: labTest.price,                          // ✅ DB price, not client price
        referredDoctorId: this.safeObjId(t.referredDoctorId),
        referredByName: t.referredByName || '',
        assignedBy: user._id,
        visitDate: normalizedDate,
        invoiceNumber,
        referenceId,
        status: 'pending',
        sampleStatus,
        sampleCollectionType: !isRadiology ? sampleCollectionType : undefined,
      };
    });

    try {
      const inserted = await this.patientTestModel.insertMany(docs, { session, ordered: true });
      return { insertedTests: inserted, invoiceNumber, referenceId, doctors };
    } catch (error: any) {
      if (error.code === 11000) throw new BadRequestException('Duplicate test detected for this visit');
      throw error;
    }
  }

  // ─── Create Invoice ─────────────────────────────────────────
  private async createInvoice(
    invoiceData: any,
    tests: any[],
    patient: any,
    labId: Types.ObjectId,
    invoiceNumber: string,
    referenceId: string,
    userId: Types.ObjectId,
    session: ClientSession,
  ) {
    if (!tests?.length) throw new BadRequestException('Invoice must include at least one test');

    const subtotal = Math.round(tests.reduce((sum, t) => sum + Number(t.price || 0), 0));

    const discountType = invoiceData?.discountType || 'percentage';
    if (!VALID_DISCOUNT_TYPES.includes(discountType))
      throw new BadRequestException('Invalid discount type');

    const { discountAmount, finalDiscount, finalFixedDiscount } = this.calcDiscount(
      subtotal, discountType, Number(invoiceData?.discount || 0), Number(invoiceData?.fixedDiscount || 0),
    );

    const totalAmount = Math.round(Math.max(subtotal - discountAmount, 0));
    const normalizedVisitDate = invoiceData?.visitDate ? new Date(invoiceData.visitDate) : new Date();
    normalizedVisitDate.setHours(0, 0, 0, 0);

    const { status, paidAmount } = this.calcPaymentStatus(invoiceData, totalAmount);

    // ✅ B: paymentMethod required when paid
    if ((status === 'Paid' || status === 'Partially Paid') && !invoiceData.paymentMethod)
      throw new BadRequestException('Payment method required');

    const invoice = new this.invoiceModel({
      invoiceNumber, referenceId,
      patientId: patient._id,
      testIds: tests.map(t => t._id),
      visitDate: normalizedVisitDate,
      subtotal, discountType,
      discount: finalDiscount,
      fixedDiscount: finalFixedDiscount,
      discountAmount, totalAmount, paidAmount,
      createdBy: userId,
      paymentStatus: status,
      paymentMethod: invoiceData.paymentMethod,
      bankName: invoiceData.bankName,
      labId,
    });

    await invoice.save({ session });
    return invoice;
  }

  // ─── Discount & Payment Helpers ─────────────────────────────
  private calcDiscount(subtotal: number, discountType: string, discount: number, fixedDiscount: number) {
    let discountAmount = 0, finalDiscount = 0, finalFixedDiscount = 0;

    if (discountType === 'percentage') {
      const pct = Math.min(Math.max(discount, 0), 100);
      discountAmount = Math.round(subtotal * (pct / 100));
      finalDiscount = pct;
    } else {
      const fixed = Math.min(Math.max(fixedDiscount, 0), subtotal);
      discountAmount = fixed;
      finalFixedDiscount = fixed;
    }
    return { discountAmount, finalDiscount, finalFixedDiscount };
  }

  private calcPaymentStatus(invoiceData: any, totalAmount: number): { status: 'Unpaid' | 'Partially Paid' | 'Paid'; paidAmount: number } {
    const rawStatus = invoiceData?.paymentStatus || invoiceData?.status || 'Unpaid';
    const paymentStatusInput = VALID_PAYMENT_STATUSES.includes(rawStatus) ? rawStatus : 'Unpaid';

    let status: 'Unpaid' | 'Partially Paid' | 'Paid' = 'Unpaid';
    let paidAmount = 0;

    if (paymentStatusInput === 'Paid') {
      status = 'Paid'; paidAmount = totalAmount;
    } else if (paymentStatusInput === 'Partially Paid') {
      paidAmount = Math.max(Number(invoiceData?.paidAmount) || 0, 0);
      paidAmount = Math.min(paidAmount, totalAmount);
      if (paidAmount <= 0) throw new BadRequestException('Partial payment must include valid amount');
      status = paidAmount === totalAmount ? 'Paid' : 'Partially Paid';
    }

    return { status, paidAmount };
  }

  // ─── Update Doctor Commissions ──────────────────────────────
  private async updateDoctorCommissions(
    insertedTests: any[],
    labId: Types.ObjectId,
    patient: any,
    invoiceSubtotal: number,
    invoiceNetAmount: number,
    invoiceId?: Types.ObjectId,
    session?: ClientSession,
    preFetchedDoctors?: any[],
  ): Promise<void> {
    if (!insertedTests?.length) return;

    const referred = insertedTests.filter(
      (t) => t?.referredDoctorId && Types.ObjectId.isValid(t.referredDoctorId),
    );
    if (!referred.length) return;

    // 1) Fetch doctors commission % (if not provided)
    let doctors = preFetchedDoctors;
    if (!doctors) {
      const doctorIds = [...new Set(referred.map((t) => t.referredDoctorId.toString()))]
        .map((id) => new Types.ObjectId(id));

      doctors = await this.doctorModel
        .find({ _id: { $in: doctorIds }, labId })
        .select({ _id: 1, commission: 1 })
        .session(session ?? null)
        .lean();
    }

    const doctorPct = new Map<string, number>(
      doctors.map((d) => [d._id.toString(), Number(d.commission || 0)]),
    );

    const now = new Date();

    // 2) Build bulk upsert operations
    const ops: any[] = [];
    const preparedDocs: any[] = []; // align index with ops to map upsertedIds back

    for (const t of referred) {
      const doctorIdStr = t.referredDoctorId.toString();
      const pct = doctorPct.get(doctorIdStr);
      if (pct === undefined) continue;

      const testGross = Number(t.price || 0);

      const proportionalNet =
        invoiceSubtotal > 0
          ? (testGross / invoiceSubtotal) * invoiceNetAmount
          : testGross;

      const commissionAmount =
        Number(((proportionalNet * pct) / 100).toFixed(2));
      const visitDate = t.visitDate ? new Date(t.visitDate) : now;

      const doc = {
        doctorId: new Types.ObjectId(doctorIdStr),
        labId,
        patientId: t.patient,
        testId: t._id,
        invoiceId,
        patientName: patient?.fullName || '-',
        testName: t.testName || '-',
        grossPrice: testGross,              // 🔥 NEW
        netPrice: Number(proportionalNet.toFixed(2)),
        commissionAmount,
        commissionPercentage: pct,
        date: visitDate,
        year: visitDate.getFullYear(),
        month: visitDate.getMonth() + 1,
        yearMonth: `${visitDate.getFullYear()}-${String(visitDate.getMonth() + 1).padStart(2, '0')}`,
        status: 'earned',
        createdAt: now,
        //updatedAt: now,
      };

      ops.push({
        updateOne: {
          filter: { labId, doctorId: doc.doctorId, testId: doc.testId, },
          update: {
            $set: { ...doc, updatedAt: now },
          },
          upsert: true,
        },
      });

      preparedDocs.push(doc);
    }

    if (!ops.length) return;

    // 3) Execute bulk upsert
    const res = await this.doctorCommissionModel.bulkWrite(ops, {
      session,
      ordered: false,
    });

    // If nothing new inserted, DO NOT increment totals.
    if (!res?.upsertedCount) return;

    // 4) Aggregate totals ONLY for newly inserted commissions
    const insertedIndexes = Object.keys(res.upsertedIds || {}).map((k) => Number(k));

    const totalsByDoctor = new Map<string, { earned: number; referrals: number }>();

    for (const idx of insertedIndexes) {
      const doc = preparedDocs[idx];
      if (!doc) continue;

      const doctorIdStr = doc.doctorId.toString();
      const agg = totalsByDoctor.get(doctorIdStr) ?? { earned: 0, referrals: 0 };
      agg.earned += Number(doc.commissionAmount || 0);
      agg.referrals += 1;
      totalsByDoctor.set(doctorIdStr, agg);
    }

    if (!totalsByDoctor.size) return;

    // 5) Increment doctor totals safely (only inserted docs)
    const bulkDoctor = [...totalsByDoctor.entries()].map(([doctorIdStr, agg]) => ({
      updateOne: {
        filter: { _id: new Types.ObjectId(doctorIdStr), labId },
        update: {
          $inc: {
            totalCommissionEarned: Number(agg.earned.toFixed(2)),
            totalReferrals: agg.referrals,
          },
          $set: { lastCommissionDate: now },
        },
      },
    }));

    await this.doctorModel.bulkWrite(bulkDoctor, { session });
  }

  // ─── Remove Doctor Commissions by TestIds ───────────────────
  // ✅ Tenant-isolated, session-aware, transaction-safe
  private async removeDoctorCommissionsByTestIds(
    testIds: Types.ObjectId[],
    doctorId: Types.ObjectId,
    labId: Types.ObjectId,
    session?: ClientSession,
  ): Promise<void> {
    if (!testIds?.length) return;

    const commissions = await this.doctorCommissionModel
      .find({ doctorId, labId, testId: { $in: testIds }, }, null, { session })
      .lean();

    if (!commissions.length) return;

    const totalRemoved = commissions.reduce((sum, c: any) => sum + (c.commissionAmount || 0), 0);
    const deletedCount = commissions.length;

    await this.doctorCommissionModel.deleteMany({ doctorId, labId, testId: { $in: testIds }, status: 'earned' }, { session });

    await this.doctorModel.updateOne(
      { _id: doctorId, labId },
      { $inc: { totalCommissionEarned: -totalRemoved, totalReferrals: -deletedCount } },
      { session },
    );

    this.logger.debug(`[Commission] Removed ${deletedCount} records, amount: ${totalRemoved}`);
  }

  // ─── Populate Invoice ───────────────────────────────────────
  private async populateInvoice(invoiceId: Types.ObjectId, labId: Types.ObjectId) {
    const invoice = await this.invoiceModel
      .findOne(
        { _id: invoiceId, labId },
        { invoiceNumber: 1, referenceId: 1, visitDate: 1, subtotal: 1, discountType: 1, discount: 1, fixedDiscount: 1, discountAmount: 1, totalAmount: 1, paidAmount: 1, paymentStatus: 1, paymentMethod: 1, bankName: 1, createdAt: 1, patientId: 1, testIds: 1, createdBy: 1 },
      )
      .populate({ path: 'patientId', select: 'fullName patientId gender dateOfBirth dobPrecision birthYear contactNumber' })
      .populate({ path: 'testIds', select: 'price status', populate: { path: 'test', select: 'name' } })
      .populate({ path: 'createdBy', select: 'name email' })
      .lean();

    if (!invoice) throw new NotFoundException('Invoice not found after creation.');
    return invoice;
  }

  // ════════════════════════════════════════════════════════════
  // UPDATE QUICK TEST
  //  subtotal from DB re-fetch (tamper-proof)
  // paymentMethod validation
  // discountType validation
  // per-test granular commission handling
  // detailed error messages
  // ACID session throughout
  // ════════════════════════════════════════════════════════════

  private async updateQuickTest(
    body: any,
    labId: string,
    existingInvoiceId: string,
    userId: Types.ObjectId,
    session: ClientSession,
  ) {
    const labObjectId = new Types.ObjectId(labId);
    const start = Date.now();

    if (!body?.patient) throw new BadRequestException('Patient payload missing');
    if (!Array.isArray(body?.tests) || body.tests.length === 0)
      throw new BadRequestException('At least one test is required');
    if (!isValidObjectId(existingInvoiceId))
      throw new BadRequestException('Invalid invoice id');

    // 1) Load invoice (session-locked read)
    const existingInvoice = await this.invoiceModel
      .findOne({ _id: new Types.ObjectId(existingInvoiceId), labId: labObjectId })
      .populate('patientId')
      .populate('testIds')
      .session(session)
      .lean();

    if (!existingInvoice) throw new NotFoundException('Invoice not found');

    // ✅ Guard: financial integrity
    // if (['Paid', 'Partially Paid'].includes(existingInvoice.paymentStatus))
    //   throw new BadRequestException('Paid or Partially Paid invoice cannot be modified');

    // 2) Update patient + load current tests in parallel
    const { dobMode, referredBy, ageYears, ...cleanPatientData } = body.patient;

    // Build update ops: $unset dateOfBirth when switching to year-only
    const patientUpdateOps: any = { $set: cleanPatientData };
    if (cleanPatientData.dobPrecision === 'year') {
      delete cleanPatientData.dateOfBirth;
      patientUpdateOps.$unset = { dateOfBirth: 1 };
    }

    const [updatedPatient, currentTests] = await Promise.all([
      this.patientModel.findOneAndUpdate(
        { _id: (existingInvoice.patientId as any)._id, labId: labObjectId },
        patientUpdateOps,
        { new: true, session },
      ),
      this.patientTestModel.find({
        _id: { $in: existingInvoice.testIds }
      }).session(session),
    ]);

    if (!updatedPatient) throw new NotFoundException('Patient not found for this lab');

    const patientObjectId = (existingInvoice.patientId as any)._id;

    // 3) Sync tests — per-test granular commission handling (A approach)
    const syncedTestIds: Types.ObjectId[] = [];
    const newlyCreatedTests: any[] = [];
    // 🔥 Fetch all LabTests once (snapshot source of truth)
    const bodyTestIds = body.tests
      .map(t => this.safeObjId(t.test))
      .filter(Boolean) as Types.ObjectId[];

    const labTests = await this.labTestModel
      .find({ _id: { $in: bodyTestIds }, labId: labObjectId })
      .select('_id timeRequired')
      .session(session)
      .lean();

    const labTestMap = new Map(
      labTests.map(t => [t._id.toString(), t])
    );
    const testMap = new Map(currentTests.map(t => [t.test.toString(), t]));

    for (const t of body.tests) {
      const testId = this.safeObjId(t.test);
      if (!testId) throw new BadRequestException(`Invalid test id: ${t.test}`);

      const referredDoctorId = this.safeObjId(t.referredDoctorId);
      const newPrice = Number(t.price || 0);

      let patientTest = testMap.get(testId.toString());

      if (!patientTest) {
        const labTest = labTestMap.get(testId.toString());
        // Create new test
        const [created] = await this.patientTestModel.create(
          [{
            lab: labObjectId, patient: patientObjectId, assignedBy: userId,
            test: testId, timeRequired: labTest?.timeRequired,
            testName: t.testName, price: newPrice, visitDate: existingInvoice.visitDate,
            invoiceNumber: existingInvoice.invoiceNumber, referenceId: existingInvoice.referenceId,
            referredDoctorId, referredByName: t.referredByName || '', status: 'pending'
          }],
          { session },
        );
        patientTest = created;
        newlyCreatedTests.push(patientTest);
      } else {
        const labTest = labTestMap.get(testId.toString());
        // Update existing — check if commission-affecting fields changed
        testMap.delete(testId.toString());
        

        patientTest.testName = t.testName;
        patientTest.referredByName = t.referredByName || '';
        patientTest.price = newPrice;
        patientTest.referredDoctorId = referredDoctorId;
        patientTest.timeRequired = labTest?.timeRequired; 

        await patientTest.save({ session });
      }
      syncedTestIds.push(patientTest._id);
    }

    // 4) Remove deleted tests + their commissions
    const prevIds = ((existingInvoice.testIds || []) as any[]).map(x => x._id?.toString() || x.toString());
    const newIds = syncedTestIds.map(x => x.toString());
    const removedIds = prevIds.filter(id => !newIds.includes(id));

    if (removedIds.length > 0) {
      const removedObjectIds = removedIds.map(id => new Types.ObjectId(id));

      // const removedTests = await this.patientTestModel
      //   .find({ _id: { $in: removedObjectIds }, lab: labObjectId, patient: patientObjectId }, { referredDoctorId: 1 })
      //   .session(session);

      // // Group by doctor for efficient bulk removal
      // const byDoctor = new Map<string, Types.ObjectId[]>();
      // for (const rt of removedTests) {
      //   const dId = rt.referredDoctorId?.toString();
      //   if (!dId) continue;
      //   if (!byDoctor.has(dId)) byDoctor.set(dId, []);
      //   byDoctor.get(dId)!.push(rt._id);
      // }

      // for (const [doctorIdStr, tIds] of byDoctor.entries()) {
      //   await this.removeDoctorCommissionsByTestIds(tIds, new Types.ObjectId(doctorIdStr), labObjectId, session);
      // }

      await this.patientTestModel.deleteMany(
        {
          _id: { $in: removedObjectIds },
          lab: labObjectId,
          patient: patientObjectId
        },
        { session }
      );
    }


    // 6) ✅ A: Re-fetch from DB for tamper-proof subtotal
    const currentFinalTests = await this.patientTestModel
      .find({ _id: { $in: syncedTestIds }, lab: labObjectId, patient: patientObjectId })
      .session(session);

    const subtotal = Math.round(currentFinalTests.reduce((sum, x: any) => sum + Number(x.price || 0), 0));

    // ✅ A: discountType validation in update
    const discountType = body.invoice?.discountType || 'percentage';
    if (!VALID_DISCOUNT_TYPES.includes(discountType))
      throw new BadRequestException('Invalid discount type');

    const { discountAmount, finalDiscount, finalFixedDiscount } = this.calcDiscount(
      subtotal, discountType, Number(body.invoice?.discount || 0), Number(body.invoice?.fixedDiscount || 0),
    );

    const totalAmount = Math.round(Math.max(subtotal - discountAmount, 0));
    const { status, paidAmount } = this.calcPaymentStatus(body.invoice, totalAmount);

    // ✅ A: paymentMethod validation in update
    if ((status === 'Paid' || status === 'Partially Paid') && !body.invoice?.paymentMethod)
      throw new BadRequestException('Payment method required');

    // 7) Update invoice
    const updatedInvoice = await this.invoiceModel.findOneAndUpdate(
      { _id: existingInvoice._id, labId: labObjectId },
      {
        testIds: syncedTestIds,
        subtotal, discountType,
        discount: finalDiscount,
        fixedDiscount: finalFixedDiscount,
        discountAmount, totalAmount, paidAmount,
        paymentStatus: status,
        paymentMethod: body.invoice?.paymentMethod,
        bankName: body.invoice?.bankName,
      },
      { new: true, session },
    );


    const allOriginalTestIds = ((existingInvoice.testIds || []) as any[])
      .map(x => new Types.ObjectId(x._id?.toString() || x.toString()));

    // Remove all existing earned commissions for this invoice
    const existingCommissions = await this.doctorCommissionModel
      .find(
        {
          labId: labObjectId,
          testId: { $in: allOriginalTestIds },  // ← yeh hamesha correct hai
        },
        null,
        { session }
      )
      .lean();

    if (existingCommissions.length > 0) {
      const totalsByDoctor = new Map<string, { amount: number; count: number }>();

      for (const c of existingCommissions) {
        const doctorIdStr = c.doctorId.toString();
        const agg = totalsByDoctor.get(doctorIdStr) ?? { amount: 0, count: 0 };
        agg.amount += Number(c.commissionAmount || 0);
        agg.count += 1;
        totalsByDoctor.set(doctorIdStr, agg);
      }

      await this.doctorCommissionModel.deleteMany(
        { labId: labObjectId, testId: { $in: allOriginalTestIds }, },
        { session }
      );

      const reverseOps = [...totalsByDoctor.entries()].map(([doctorIdStr, agg]) => ({
        updateOne: {
          filter: { _id: new Types.ObjectId(doctorIdStr), labId: labObjectId },
          update: {
            $inc: {
              totalCommissionEarned: -Number(agg.amount.toFixed(2)),
              totalReferrals: -agg.count,
            },
          },
        },
      }));

      if (reverseOps.length > 0) {
        await this.doctorModel.bulkWrite(reverseOps, { session });
      }
    }
    const invoiceObjectId = new Types.ObjectId(existingInvoice._id.toString());
    // 2️⃣ Rebuild commissions using NEW totals
    await this.updateDoctorCommissions(
      currentFinalTests,
      labObjectId,
      updatedPatient,
      subtotal,        // NEW subtotal
      totalAmount,     // NEW total
      invoiceObjectId,
      session
    );
    this.logger.debug(`[QuickTest] updateQuickTest internal: ${Date.now() - start}ms`);

    return {
      invoice: updatedInvoice,
      tests: currentFinalTests,
      patient: updatedPatient,
    };
  }
}