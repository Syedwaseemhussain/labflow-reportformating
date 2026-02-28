import { IsNotEmpty, IsOptional, IsIn, IsString, IsEnum, IsNumber, IsBoolean, IsMongoId } from 'class-validator';

export class CreatePatientTestDto {

  @IsNotEmpty()
  @IsString()
  patient: string;

  @IsNotEmpty()
  @IsString()
  testId: string;

  @IsNotEmpty()
  testName: string; // ✅ Save incoming testName here

  @IsOptional()
  @IsNumber()
  price?: number;

  @IsOptional()
  @IsString()
  assignedBy?: string;

  @IsString()
  @IsOptional()
  visitDate?: string; // ✅ optional so it defaults to today

  @IsOptional()
  @IsMongoId()
  referredDoctorId?: string; // ✅ NEW FIELD

  @IsString()
  @IsOptional()
  referredByName?: string;

  @IsOptional()
  @IsEnum(['pending', 'completed', 'cancelled'])
  status?: 'pending' | 'completed' | 'cancelled';

  @IsOptional()
  @IsEnum(['pending', 'completed'])
  sampleStatus?: 'pending' | 'completed';

  @IsOptional()
  @IsEnum(['lab', 'outside', 'home'])
  sampleCollectionType?: 'lab' | 'outside' | 'home';
}


export class UpdateStatusDto {
  @IsString()
  @IsIn(['pending', 'in-progress', 'completed', 'approved'])
  status: string;

  @IsOptional()
  @IsBoolean()
  printedOnly?: boolean;
}