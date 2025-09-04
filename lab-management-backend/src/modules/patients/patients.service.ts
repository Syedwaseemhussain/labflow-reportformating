// src/modules/patient/patient.service.ts
import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  Patient,
  PatientDocument,
} from './schemas/patient.schema';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';

const CNIC_REGEX = /^\d{5}-\d{7}-\d{1}$/;

@Injectable()
export class PatientService {
  constructor(
    @InjectModel(Patient.name)
    private readonly patientModel: Model<PatientDocument>,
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


}
