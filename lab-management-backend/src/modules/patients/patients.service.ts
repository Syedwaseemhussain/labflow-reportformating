// src/modules/patient/patient.service.ts
import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectModel, InjectConnection } from '@nestjs/mongoose';
import { Model, Types, Connection } from 'mongoose';
import {
  Patient,
  PatientDocument,
} from './schemas/patient.schema';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { Invoice, InvoiceDocument } from '@modules/finances/invoices/schemas/invoice.schema';
import { Doctor, DoctorDocument } from '@modules/doctors/schemas/doctor.schema';
import { PatientTest, PatientTestDocument } from '@modules/laboratories/patient-tests/schemas/patient-test.schema';
import { generateInvoiceNumber } from '@shared/common/utils/generate-invoice-number';
import { InvoiceCounterSchema } from '@modules/finances/invoices/schemas/invoice-counter.schema';
import { PatientAccessService } from '@/modules/patient-access/patient-access.service';



const CNIC_REGEX = /^\d{5}-\d{7}-\d{1}$/;

@Injectable()
export class PatientService {
  constructor(
    @InjectModel(Patient.name)
    private readonly patientModel: Model<PatientDocument>,

    @InjectModel(Invoice.name)
    private invoiceModel: Model<InvoiceDocument>,

    @InjectModel(PatientTest.name)
    private patientTestModel: Model<PatientTestDocument>,

    @InjectModel(Doctor.name)
    private doctorModel: Model<DoctorDocument>,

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

  // If your controller calls create(payload) (recommended):
  async create(payload: CreatePatientDto & { labId: string }) {
    const labId = new Types.ObjectId(payload.labId);
    const data = { ...payload } as any;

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

    // ---- Create ----
    try {
      const doc = await this.patientModel.create({
        ...data,
        labId,
      });
      return doc;
    } catch (e: any) {
      if (e?.code === 11000) {
        if (e.keyPattern?.patientId) throw new ConflictException('Generated patientId already exists, retry');
        if (e.keyPattern?.idNumber) throw new ConflictException('ID already exists for this lab');
        if (e.keyPattern?.cnic) throw new ConflictException('CNIC already exists for this lab');
      }
      throw e;
    }
  }

  // patient.service.ts mein yeh simple method add karo
  private calculateAge(patient: any): string {
    // 1. Exact DOB available hai to
    if (patient.dateOfBirth) {
      const birthDate = new Date(patient.dateOfBirth);
      const today = new Date();

      let years = today.getFullYear() - birthDate.getFullYear();
      let months = today.getMonth() - birthDate.getMonth();
      let days = today.getDate() - birthDate.getDate();

      // Simple adjustment
      if (days < 0) {
        months--;
        // Previous month ke days add karo
        days += new Date(today.getFullYear(), today.getMonth(), 0).getDate();
      }
      if (months < 0) {
        years--;
        months += 12;
      }

      if (years > 0) return `${years} years`;
      if (months > 0) return `${months} months`;
      return `${days} days`;
    }

    // 2. Sirf year pata hai to (common in Pakistan)
    if (patient.birthYear) {
      const years = new Date().getFullYear() - patient.birthYear;
      return `${years} years`;
    }

    // 3. Kuch nahi pata to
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
    labId: string,
    page = 1,
    pageSize = 25,
    search?: string,
    sortBy: string = 'createdAt',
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

    const [data, total] = await Promise.all([
      this.patientModel
        .find(filter)
        .collation({ locale: 'en', strength: 1 }) // ✅ Case-insensitive sorting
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

  async quickTest(
    body: {
      patient: any;
      tests: { test: string; testName: string; price: number; referredDoctorId?: string; referredByName?: string; }[];
      invoice: any;
      isUpdate?: boolean;
      existingInvoiceId?: string;
    },
    labId: string,
    labShortCode: string,
  ) {
    if (!body?.tests || body.tests.length === 0) throw new BadRequestException("No tests provided!");

    // ✅ UPDATE MODE
    if (body.isUpdate && body.existingInvoiceId) {
      return await this.updateQuickTest(body, labId, body.existingInvoiceId);
    }

    try {
      // --- 1. Patient FIND LOGIC (pehle check karo, fir create karo) ---
      let patient: any = null;
      const normName = (body.patient.fullName || '').trim().toLowerCase();

      // 1.1 By name+contact+dob/year
      patient = await this.patientModel.findOne({
        labId: new Types.ObjectId(labId),
        normalizedFullName: normName,
        contactNumber: body.patient.contactNumber,
        ...(body.patient.dateOfBirth ? { dateOfBirth: body.patient.dateOfBirth } : {}),
        ...(body.patient.birthYear ? { birthYear: body.patient.birthYear } : {}),
      });

      // 1.2 By idType/idNumber (CNIC/passport etc.)
      if (!patient && body.patient.idType && body.patient.idNumber) {
        patient = await this.patientModel.findOne({
          labId: new Types.ObjectId(labId),
          idType: body.patient.idType,
          idNumber: body.patient.idNumber,
        });
      }

      // 1.3 Agar nahi mila, toh create karo (UI fields clean karo)
      if (!patient) {
        const { dobMode, referredBy, ...patientData } = body.patient;
        const patientId = `${labShortCode}-PAT-${Math.floor(1000 + Math.random() * 9000)}`;
        patient = await this.patientModel.create([
          {
            ...patientData,
            labId: new Types.ObjectId(labId),
            patientId,
            normalizedFullName: normName
          }
        ]);
        patient = patient[0];
      }

      // --- 2. Invoice Number ---
      const invoiceNumber = await generateInvoiceNumber(labShortCode, labId, this.invoiceCounterModel);

      // --- 3. Duplicate Test Prevention ---
      const visitDate = body.invoice?.visitDate || new Date();
      for (const test of body.tests) {
        const exists = await this.patientTestModel.findOne({
          lab: new Types.ObjectId(labId),
          patient: patient._id,
          test: new Types.ObjectId(test.test),
          visitDate,
          status: { $in: ["pending", "in-progress"] }
        });

        if (exists) throw new BadRequestException(`Test "${test.testName}" already exists for this patient!`);
      }

      // --- 4. Insert Tests ---
      const insertedTests = await this.patientTestModel.insertMany(
        body.tests.map(test => ({
          lab: new Types.ObjectId(labId),
          patient: new Types.ObjectId(patient._id),
          assignedBy: body.invoice.createdBy ? new Types.ObjectId(body.invoice.createdBy) : undefined,
          test: new Types.ObjectId(test.test),
          testName: test.testName,
          price: test.price,
          visitDate,
          invoiceNumber,
          referredDoctorId: test.referredDoctorId ? new Types.ObjectId(test.referredDoctorId) : undefined,
          referredByName: test.referredByName || "",
        })),
      );


      // --- 5. Doctor Referral Commission Update ---
      for (const test of insertedTests) {
        if (test.referredDoctorId) {
          const doctor = await this.doctorModel.findOne({
            _id: new Types.ObjectId(test.referredDoctorId),
            labId: new Types.ObjectId(labId) // OBJECTID
          });
          if (doctor) {
            const commissionEarned = (test.price * (doctor.commission || 0)) / 100;
            await this.doctorModel.updateOne(
              { _id: test.referredDoctorId },
              {
                $push: {
                  patients: {
                    patient: patient._id,
                    test: test.test,
                    testName: test.testName,
                    testPrice: test.price,
                    visitDate: test.visitDate,
                    commissionEarned,
                  },
                }
              },
            );
          }
        }
      }

      // --- 6. Invoice Calculation ---
      const testIds = insertedTests.map(t => t._id);
      const subtotal = insertedTests.reduce((sum, t) => sum + t.price, 0);
      const discount = Number(body.invoice?.discount || 0);
      const discountAmount = Math.round(subtotal * (discount / 100));
      const totalAmount = subtotal - discountAmount;
      let status: 'Unpaid' | 'Partially Paid' | 'Paid' = 'Unpaid';
      let paidAmount = 0;

      if (body.invoice.status === 'Paid') {
        status = 'Paid';
        paidAmount = totalAmount;
      } else if (body.invoice.paymentStatus === 'Partially Paid') {
        paidAmount = Number(body.invoice.paidAmount) || 0;
        if (paidAmount >= totalAmount) {
          status = 'Paid';
          paidAmount = totalAmount;
        } else if (paidAmount > 0) {
          status = 'Partially Paid';
        } else {
          throw new BadRequestException("Partial payment must include a valid paid amount");
        }
      }

      // --- 7. Create Invoice ---
      const invoice = new this.invoiceModel({
        invoiceNumber,
        patientId: new Types.ObjectId(patient._id),
        testIds: testIds.map(tid => new Types.ObjectId(tid)),
        visitDate,
        subtotal,
        discount,
        totalAmount,
        paidAmount,
        createdBy: body.invoice.createdBy ? new Types.ObjectId(body.invoice.createdBy) : undefined,
        paymentStatus: status,
        paymentMethod: body.invoice.paymentMethod,
        bankName: body.invoice.bankName,
        labId: new Types.ObjectId(labId),
      });

      await invoice.save();

      // --- 8.  Generate Access PIN etc. ---
      await this.patientAccessService.generateAccessPin(patient._id, labId, invoice.id);

      // --- 9. Return ---

      const populatedTests = await this.patientTestModel.find({ _id: { $in: testIds } })
        .populate("test")
        .populate("patient");

      const populatedInvoice = await this.invoiceModel.findById(invoice._id)
        .populate("patientId")  // ← CRITICAL: Populate patient data
        .populate({
          path: "testIds",
          populate: {
            path: "test",
            select: "name price"  // ← Populate test details
          }
        })
        .populate({
          path: "createdBy",
          select: "name email"  // ← Populate creator details
        });

      if (!populatedInvoice) {
        throw new NotFoundException("Invoice not found after creation.");
      }
      return {
        invoice: {
          ...populatedInvoice.toObject(),
          patient: populatedInvoice.patientId,    // ← Yeh sari patient details dega (fields included)
        },
        tests: populatedTests.map(t => ({
          testName: typeof t.test === "object" && t.test !== null && "testName" in t.test
            ? t.test.testName
            : t.testName,
          price: typeof t.test === "object" && t.test !== null && "price" in t.test
            ? t.test.price
            : t.price,
          // aur fields
        })),
        patient: populatedInvoice.patientId,
      };

    } catch (err) {
      throw err;
    }
  }
  // ✅  Update 
  private async updateQuickTest(
    body: any,
    labId: string,
    existingInvoiceId: string
  ) {
    try {
      // 1. Find existing invoice
      const existingInvoice = await this.invoiceModel.findById(existingInvoiceId)
        .populate('patientId')
        .populate('testIds');

      if (!existingInvoice) {
        throw new NotFoundException('Invoice not found');
      }

        const { dobMode, referredBy, ...cleanPatientData } = body.patient;
      // 2. Update Patient
      await this.patientModel.findByIdAndUpdate(
        existingInvoice.patientId._id,
        cleanPatientData 
      );

      // 3. Cancel old tests (soft delete)
      await this.patientTestModel.updateMany(
        { _id: { $in: existingInvoice.testIds } },
        {
          status: "cancelled",
          cancelledAt: new Date(),
          cancellationReason: "Updated invoice"
        }
      );

      // 4. Create new tests
      const insertedTests = await this.patientTestModel.insertMany(
        body.tests.map(test => ({
          lab: new Types.ObjectId(labId),
          patient: existingInvoice.patientId._id,
          assignedBy: body.invoice.createdBy ? new Types.ObjectId(body.invoice.createdBy) : undefined,
          test: new Types.ObjectId(test.test),
          testName: test.testName,
          price: test.price,
          visitDate: body.invoice?.visitDate || existingInvoice.visitDate,
          invoiceNumber: existingInvoice.invoiceNumber, // ✅ Same invoice number
          referredDoctorId: test.referredDoctorId ? new Types.ObjectId(test.referredDoctorId) : undefined,
          referredByName: test.referredByName || "",
        })),
      );

      // 5. Update Doctor Referrals
      for (const test of insertedTests) {
        if (test.referredDoctorId) {
          const doctor = await this.doctorModel.findOne({
            _id: new Types.ObjectId(test.referredDoctorId),
            labId: new Types.ObjectId(labId)
          });
          if (doctor) {
            const commissionEarned = (test.price * (doctor.commission || 0)) / 100;
            await this.doctorModel.updateOne(
              { _id: test.referredDoctorId },
              {
                $push: {
                  patients: {
                    patient: existingInvoice.patientId._id,
                    test: test.test,
                    testName: test.testName,
                    testPrice: test.price,
                    visitDate: test.visitDate,
                    commissionEarned,
                  },
                }
              },
            );
          }
        }
      }

      // 6. Update Invoice
      const testIds = insertedTests.map(t => t._id);
      const subtotal = insertedTests.reduce((sum, t) => sum + t.price, 0);
      const discount = Number(body.invoice?.discount || 0);
      const discountAmount = Math.round(subtotal * (discount / 100));
      const totalAmount = subtotal - discountAmount;

      // Payment status logic
      let status: 'Unpaid' | 'Partially Paid' | 'Paid' = 'Unpaid';
      let paidAmount = 0;

      if (body.invoice.status === 'Paid') {
        status = 'Paid';
        paidAmount = totalAmount;
      } else if (body.invoice.paymentStatus === 'Partially Paid') {
        paidAmount = Number(body.invoice.paidAmount) || 0;
        if (paidAmount >= totalAmount) {
          status = 'Paid';
          paidAmount = totalAmount;
        } else if (paidAmount > 0) {
          status = 'Partially Paid';
        }
      }

      const updatedInvoice = await this.invoiceModel.findByIdAndUpdate(
        existingInvoiceId,
        {
          testIds: testIds.map(tid => new Types.ObjectId(tid)),
          subtotal,
          discount,
          totalAmount,
          paidAmount,
          paymentStatus: status,
          paymentMethod: body.invoice.paymentMethod,
          bankName: body.invoice.bankName,
        },
        { new: true }
      ).populate('patientId').populate('testIds');

      return {
        invoice: updatedInvoice,
        tests: insertedTests,
        patient: existingInvoice.patientId
      };

    } catch (error) {
      throw error;
    }
  }

}