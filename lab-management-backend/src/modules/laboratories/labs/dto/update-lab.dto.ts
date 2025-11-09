import { IsOptional, IsString, IsMobilePhone, IsIn, IsArray, IsBoolean, IsDateString, MaxLength } from 'class-validator';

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
  @IsBoolean()
  showUnverifiedWatermark?: boolean;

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

  // ✅ Urdu Support Fields Add Karen
  @IsOptional()
  @IsString()
  nameUrdu?: string;

  @IsOptional()
  @IsString()
  addressUrdu?: string;

  @IsOptional()
  @IsBoolean()
  enableUrduSupport?: boolean;

  @IsOptional()
  @IsBoolean()
  showUrduName?: boolean;

  @IsOptional()
  @IsBoolean()
  showUrduAddress?: boolean;

  @IsOptional()
  @IsBoolean()
  showEnglishName?: boolean;

  @IsOptional()
  @IsBoolean()
  showEnglishAddress?: boolean;

  @IsOptional()
  @IsString()
  themeColor?: string;

  @IsOptional()
  @IsString()
  accentColor?: string;

  @IsOptional()
  @IsString()
  letterheadFormat?: string;

  @IsOptional() @IsBoolean()
  lablogoWatermark?: boolean;

  @IsOptional() @IsString()
  lablogoWatermarkUrl?: string;

  @IsOptional()
  @IsBoolean()
  useWelfareFormat?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  projectText?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  ngoName?: string;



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

