import { Injectable, UnauthorizedException, NotFoundException } from '@nestjs/common';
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

    //console.log("🔍 Trying to find patient with ID:", patientId);

    let patient = await this.patientModel.findOne({ patientId });

    if (!patient && Types.ObjectId.isValid(patientId)) {
      patient = await this.patientModel.findById(patientId);
    }

    if (!patient) {
      throw new NotFoundException("Patient not found");
    }
    const plainPin = this.createRandomPin();
    //const hashed = await bcrypt.hash(plainPin, 10);

    const expiryDays = parseInt(process.env.PATIENT_PIN_EXPIRY_DAYS || "30", 10);
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + expiryDays); // Valid for 7 days

    await this.accessModel.create({
      patientId: patient._id,
      labId: new Types.ObjectId(labId),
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
    // ✅ Step 1: Find patient record first
    const patient = await this.patientModel.findOne({ patientId });
    if (!patient) {
      throw new NotFoundException("Patient not found");
    }

    // ✅ Step 2: Use patientId AND labId to lookup latest PIN
    const access = await this.accessModel
      .findOne({ patientId: patient._id })
      .sort({ createdAt: -1 });

    if (!access || new Date() > access.expiresAt) {
      throw new UnauthorizedException("Access PIN expired or not found");
    }

    // ✅ Step 3: Validate pin
    if (pin !== access.accessPin) {
      throw new UnauthorizedException("Invalid PIN");
    }

    // ✅ Step 4: Generate token
    const payload = {
      sub: patient._id,
      role: 'patient',
      patientId: patient.patientId,
      labId: patient.labId,
    };

    const token = this.jwtService.sign(payload, {
      secret: process.env.JWT_SECRET,
      expiresIn: '7d',
    });

    /* console.log("✅ Login Success →", {
      patientId: patient.patientId,
      name: patient.fullName,
      inputPin: pin,
      storedPin: access.accessPin,
    });*/

    return {
      message: "Access granted",
      token,
      patientId: patient.patientId,
      name: patient.fullName,
    };
  }

  // Access Patient on Report
  async getAccessPinByPatientId(patientId: string) {
    // ✅ Step 1: Find patient record first
    const patient = await this.patientModel.findOne({ patientId });
    if (!patient) {
      throw new NotFoundException("Patient not found");
    }

    // ✅ Step 2: Use patientId to lookup latest PIN (loginViaSlip ki tarah)
    const access = await this.accessModel
      .findOne({ patientId: patient._id })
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

}

