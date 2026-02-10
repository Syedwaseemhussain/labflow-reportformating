// src/modules/patients/dto/patient.dto.ts
import { Exclude, Expose } from 'class-transformer';

@Exclude()
export class PatientDto {
    @Expose()
    patientId: string;

    @Expose()
    fullName: string;

    @Expose()
    labId: string;

    @Expose()
    gender: string;

    @Expose()
    dobPrecision: string;

    @Expose()
    dateOfBirth?: Date;

    @Expose()
    birthYear?: number;

    @Expose()
    patientType?: string;

    @Expose()
    contactNumber?: string;

    @Expose()
    email?: string;

    @Expose()
    idType?: string;

    @Expose()
    idNumber?: string;

    @Expose()
    bFormNumber?: string;

    @Expose()
    parentCnic?: string;

    @Expose()
    guardianName?: string;

    @Expose()
    mrNo?: string;

    @Expose()
    defaultDiscount?: number;
}
