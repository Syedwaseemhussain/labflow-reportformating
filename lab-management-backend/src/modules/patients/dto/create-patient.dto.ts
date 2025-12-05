import {
  IsString, IsOptional, IsNotEmpty, IsEmail, Matches,
  IsDate, IsMobilePhone, IsEnum, ValidateIf, IsNumber,
  Min, Max, Validate
} from 'class-validator';
import { Type, Transform } from 'class-transformer';

export enum DobPrecision {
  DATE = 'date',
  YEAR = 'year',
}
export enum IdType {
  NONE = 'none',
  CNIC = 'cnic',
  BFORM = 'bform',
  PASSPORT = 'passport',
  NICOP = 'nicop',
}

export enum PatientType {
  NORMAL = 'normal',
  SUBSIDIZED = 'subsidized',
  CHARITY = 'charity',
}

// ---- helpers ----
const CNIC_REGEX = /^\d{5}-\d{7}-\d{1}$/;

// Custom validator: for BFORM, at least one of bFormNumber/parentCnic/guardianName
import { ValidatorConstraint, ValidatorConstraintInterface } from 'class-validator';

@ValidatorConstraint({ name: 'BFormAtLeastOne', async: false })
class BFormAtLeastOne implements ValidatorConstraintInterface {
  validate(_: any, args: any) {
    const o = args.object as CreatePatientDto;
    if (o.idType !== IdType.BFORM) return true;
    return Boolean(o.bFormNumber?.trim() || o.parentCnic?.trim() || o.guardianName?.trim());
  }
  defaultMessage() {
    return 'For B-Form, provide at least one of: bFormNumber, parentCnic, or guardianName';
  }
}

export class CreatePatientDto {
  // Usually server generates patientId; keep optional if you support external import
  @IsOptional()
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  patientId?: string;

  @IsOptional()
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  mrNo?: string;

  @IsOptional()
  @IsEnum(PatientType, { message: 'patientType must be normal, subsidized, or charity' })
  patientType?: PatientType = PatientType.NORMAL;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  defaultDiscount?: number = 0;

  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => value?.trim())
  fullName!: string;

  // (Optional) make gender stricter with an enum if you want
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => value?.trim().toLowerCase())
  gender!: string; // 'male' | 'female' | 'other'

  //@IsNotEmpty()
  @IsOptional()
  @IsMobilePhone('en-PK', {}, { message: 'Invalid Pakistani mobile number' })
  @Transform(({ value }) => (typeof value === 'string' ? value.replace(/\D/g, '') : value))
  contactNumber?: string;

  @IsOptional()
  @IsEmail({}, { message: 'Invalid email address' })
  @Transform(({ value }) => value?.trim().toLowerCase())
  email?: string;

  // DO NOT accept normalizedFullName from client; compute server-side
  // (remove from DTO)
  // normalizedFullName?: string;

  // ---- DOB / Age Handling ----
  @IsEnum(DobPrecision, { message: 'dobPrecision must be "date" or "year"' })
  dobPrecision!: DobPrecision;

  @ValidateIf(o => o.dobPrecision === DobPrecision.DATE)
  @Type(() => Date)
  @IsDate({ message: 'Invalid date format for dateOfBirth' })
  dateOfBirth?: Date;

  @ValidateIf(o => o.dobPrecision === DobPrecision.YEAR)
  @Type(() => Number)
  @IsNumber()
  @Min(1900)
  @Max(new Date().getFullYear())
  birthYear?: number;

  // ---- Flexible ID Model ----
  @IsEnum(IdType, { message: 'Invalid idType' })
  idType!: IdType;

  // Require idNumber only for adult IDs (CNIC/PASSPORT/NICOP), not for NONE or BFORM
  @ValidateIf(o =>
    o.idType === IdType.CNIC ||
    o.idType === IdType.PASSPORT ||
    o.idType === IdType.NICOP
  )
  @IsNotEmpty({ message: 'idNumber is required for selected idType' })
  @IsString()
  @Transform(({ value }) => value?.trim())
  idNumber?: string;


  // ---- Child / B-Form Info ----
  @ValidateIf(o => o.idType === IdType.BFORM)
  @IsOptional()
  @IsString()
  @Transform(({ value }) => value?.trim())
  bFormNumber?: string;

  @ValidateIf(o => o.idType === IdType.BFORM)
  @IsOptional()
  @IsString()
  @Matches(CNIC_REGEX, {
    message: 'Parent CNIC must follow the pattern 12345-1234567-1',
  })
  @Transform(({ value }) => value?.trim())
  parentCnic?: string;

  @ValidateIf(o => o.idType === IdType.BFORM)
  @IsOptional()
  @IsString()
  @Transform(({ value }) => value?.trim())
  guardianName?: string;



  // ---- Legacy / Extra (if you still accept it from client) ----
  @IsOptional()
  @IsString()
  @Transform(({ value }) => value?.trim())
  cnic?: string; // Prefer using idType/idNumber instead


}
