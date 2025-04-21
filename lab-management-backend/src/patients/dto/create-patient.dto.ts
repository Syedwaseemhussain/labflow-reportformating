import {
  IsString,
  IsOptional,
  IsNotEmpty,
  IsEmail,
  Matches,
  IsDate,
  IsMobilePhone,
  IsBoolean,
  ValidateIf,
} from 'class-validator';
import { Type } from 'class-transformer';


export class CreatePatientDto {
  @IsOptional()
  @IsString()
  labId?: string;

  @IsOptional()
  @IsString()
  patientId?: string;


  @IsString()
  @IsNotEmpty()
  fullName: string;

  // ✅ Only for adult patients
  @ValidateIf((o) => !o.isChild)
  @IsNotEmpty()
  @IsString()
  @Matches(/^\d{5}-\d{7}-\d{1}$/, {
    message: 'CNIC must follow the pattern 12345-1234567-1',
  })
  cnic?: string;

  // ✅ Only for child patients
  @ValidateIf((o) => o.isChild)
  @IsNotEmpty()
  @IsString()
  @Matches(/^\d{5}-\d{7}-\d{1}$/, {
    message: 'Parent CNIC must follow the pattern 12345-1234567-1',
  })
  parentCnic?: string;

  @IsNotEmpty()
  @Type(() => Date)
  @IsDate({ message: 'Invalid date format for dateOfBirth' })
  dateOfBirth: Date;

  @IsString()
  @IsNotEmpty()
  gender: string;

  @IsNotEmpty()
  @IsMobilePhone('en-PK', {}, { message: 'Invalid Pakistani mobile number' })
  contactNumber: string;

  @IsOptional()
  @IsEmail({}, { message: 'Invalid email address' })
  email?: string;

  @IsOptional()
  @IsString()
  referredBy?: string;

  @IsOptional()
  @IsBoolean()
  isChild?: boolean;

  @IsOptional()
  @IsString()
  normalizedFullName?: string;
}
