import { Injectable, UnauthorizedException, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { Patient, PatientDocument } from '@/modules/patients/schemas/patient.schema';
import { PatientAccess, PatientAccessDocument } from './schemas/patient-access.schema';


@Injectable()
export class PatientAccessService {
  constructor(
    @InjectModel(Patient.name) private patientModel: Model<PatientDocument>,
    @InjectModel(PatientAccess.name) private accessModel: Model<PatientAccessDocument>,
    private readonly jwtService: JwtService,
  ) { }

  // 🔐 Generate and store a new PIN for a patient
  async generateAccessPin(patientId: string, labId: string, invoiceId?: string) {

    const labObjectId = new Types.ObjectId(labId);

     let patient: PatientDocument | null = null;

    // 1️⃣ If valid ObjectId → lookup by _id + labId
    if (Types.ObjectId.isValid(patientId)) {
      patient = await this.patientModel.findOne({
        _id: new Types.ObjectId(patientId),
        labId: labObjectId,
      });
    }

    // 2️⃣ If not found → try business patientId
    if (!patient) {
      patient = await this.patientModel.findOne({
        patientId,
        labId: labObjectId,
      });
    }

    if (!patient) {
      throw new NotFoundException("Patient not found");
    }

    const plainPin = this.createRandomPin();

    const expiryDays = parseInt(process.env.PATIENT_PIN_EXPIRY_DAYS || "30", 10);
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + expiryDays);

    await this.accessModel.create({
      patientId: patient._id,
      labId: labObjectId,
      accessPin: plainPin,
      createdByInvoiceId: invoiceId || null,
      expiresAt,
    });

    return {
      accessPin: plainPin,
      expiresAt,
    };
  }

  private createRandomPin(length = 6): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
    return Array.from({ length }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  }

  async loginViaSlip(patientId: string, pin: string) {

    // 1️⃣ Find access record by PIN first
    const access = await this.accessModel
      .findOne({ accessPin: pin })
      .sort({ createdAt: -1 });

    if (!access || new Date() > access.expiresAt) {
      throw new UnauthorizedException('Access PIN expired or invalid');
    }

    // 2️⃣ Load patient using ObjectId + labId from access record
    const patient = await this.patientModel.findOne({
      _id: access.patientId,          // ObjectId
      labId: access.labId,            // tenant enforced
      patientId,                      // extra safety (ASM1-PAT-94)
    });

    if (!patient) {
      throw new NotFoundException('Patient not found');
    }

    // 3️⃣ Issue PATIENT-ONLY JWT
    const token = this.jwtService.sign(
      {
        sub: patient.patientId,               // business ID
        labId: access.labId.toString(),
        typ: 'patient',
        aud: 'labflow_patient',
      },
      {
        secret: process.env.PATIENT_JWT_SECRET,
        // Keep in sync with patient_access cookie maxAge (24h) unless overridden
        expiresIn: process.env.PATIENT_JWT_EXPIRES || '24h',
      }
    );

    return {
      message: 'Access granted',
      token,
      patientId: patient.patientId,
      name: patient.fullName,
    };
  }


  // Access Patient on Report
  async getAccessPinByPatientId(patientId: string, labId: string) {
    if (!Types.ObjectId.isValid(labId)) {
      throw new BadRequestException('Invalid labId');
    }

    // ✅ Step 1: Find patient record first
    const patient = await this.patientModel.findOne({
      patientId,
      labId: new Types.ObjectId(labId),
    });
    if (!patient) {
      throw new NotFoundException("Patient not found");
    }

    // ✅ Step 2: Use patientId to lookup latest PIN (loginViaSlip ki tarah)
    const access = await this.accessModel
      .findOne({ patientId: patient._id, labId: new Types.ObjectId(labId), })
      .sort({ createdAt: -1 });

    if (!access || new Date() > access.expiresAt) {
      throw new NotFoundException("Access PIN expired or not found");
    }

    // ✅ Step 3: Return only access pin (NO token generation)
    return {
      patientId: patient.patientId,
      accessPin: access.accessPin
    };
  }


  //----------------------- Batch access pins method  ------------------------------------------
  async getBatchAccessPins(patientIds: string[], labId: string) {
    if (!patientIds || patientIds.length === 0) {
      return {
        success: true,
        count: 0,
        accessPins: {},
        timestamp: new Date().toISOString(),
      };
    }

    // STEP 1: Get valid patients
    const patients = await this.patientModel.find({
      patientId: { $in: patientIds }
    }).select('_id patientId').lean();

    const patientIdToObjectId: Record<string, string> = {};
    patients.forEach(p => (patientIdToObjectId[p.patientId] = p._id.toString()));

    const missingPatientIds = patientIds.filter(id => !patientIdToObjectId[id]);
    const validObjectIds = Object.values(patientIdToObjectId).map(id => new Types.ObjectId(id));

    if (validObjectIds.length === 0) {
      return {
        success: true,
        count: 0,
        accessPins: {},
        missingPatientIds,
        timestamp: new Date().toISOString(),
      };
    }

    // STEP 2: Fetch latest access pins using pipeline
    const accessRecords = await this.accessModel.aggregate([
      {
        $match: {
          patientId: { $in: validObjectIds },
          labId: new Types.ObjectId(labId)
        }
      },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: "$patientId",
          accessPin: { $first: "$accessPin" },
          expiresAt: { $first: "$expiresAt" }
        }
      }
    ]);

    const accessMap: Record<string, any> = {};
    accessRecords.forEach(r => (accessMap[r._id.toString()] = r));

    const accessPins: Record<string, string | null> = {};
    const expiredPatientIds: string[] = [];
    const noAccessPatientIds: string[] = [];
    const now = Date.now();

    // STEP 3: Construct result
    patients.forEach(patient => {
      const rec = accessMap[patient._id.toString()];

      if (!rec) {
        noAccessPatientIds.push(patient.patientId);
        accessPins[patient.patientId] = null;
      } else if (now > new Date(rec.expiresAt).getTime()) {
        expiredPatientIds.push(patient.patientId);
        accessPins[patient.patientId] = null;
      } else {
        accessPins[patient.patientId] = rec.accessPin;
      }
    });

    missingPatientIds.forEach(id => {
      accessPins[id] = null;
    });

    return {
      success: true,
      count: Object.values(accessPins).filter(Boolean).length,
      accessPins,
      metadata: {
        totalRequested: patientIds.length,
        foundPatients: patients.map(p => p.patientId),
        missingPatientIds,
        expiredPatientIds,
        noAccessPatientIds,
      },
      timestamp: new Date().toISOString(),
    };
  }


  // ✅ Helper method for bulk operations
  async getAccessPinsForReports(reports: any[], labId: string): Promise<Record<string, string | null>> {
    const patientIds = reports
      .map(r => r.patientTest?.patient?.patientId || r.patient?.patientId || r.patientId)
      .filter(id => typeof id === 'string');

    const result = await this.getBatchAccessPins(patientIds, labId);
    return result.accessPins;
  }


}

