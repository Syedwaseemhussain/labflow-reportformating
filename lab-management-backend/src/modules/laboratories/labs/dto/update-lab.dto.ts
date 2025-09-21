import { IsOptional, IsString, IsMobilePhone, IsIn, IsArray, IsBoolean, IsDateString } from 'class-validator';

export class UpdateLabDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  email?: string;

  @IsOptional()
  @IsString()
  clinicRegNumber?: string;

  @IsOptional()
  @IsBoolean()
  showClinicRegOnReport?: boolean;

  @IsOptional()
  @IsString()
  legalDisclaimer?: string;

  @IsOptional()
  @IsBoolean()
  showLegalDisclaimer?: boolean;

  @IsOptional()
  @IsString()
  @IsMobilePhone('en-PK', {}, { message: 'Invalid Pakistani mobile number' })
  phone?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  zip?: string;

  // 🆕 New branding fields
  @IsOptional()
  @IsString()
  tagline?: string;

  @IsOptional()
  @IsString()
  logoUrl?: string;

  @IsOptional()
  @IsString()
  contact?: string;

  @IsOptional()
  @IsString()
  footerNote?: string;

  @IsOptional()
  @IsArray()
  @IsIn(['Pathology', 'Radiology'], { each: true })
  departments?: string[];

  //------------------ Admin Display-------------------

  @IsOptional() @IsIn(['Premium', 'Standard', 'Basic', 'Trial'])
  plan?: string;

  @IsOptional() @IsIn(['Active', 'Suspended', 'Inactive'])
  status?: string;

  @IsOptional() @IsDateString()
  expiryDate?: Date;

  // For owner transfer (rare, super admin only)
  @IsOptional() @IsString()
  owner?: string; // Types.ObjectId

}

