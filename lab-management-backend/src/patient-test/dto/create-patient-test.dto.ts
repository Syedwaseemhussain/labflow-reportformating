import { IsNotEmpty, IsOptional, IsString, IsEnum, IsNumber, IsBoolean } from 'class-validator';

export class CreatePatientTestDto {
  @IsNotEmpty()
  @IsString()
  lab: string;

  @IsNotEmpty()
  @IsString()
  patient: string;

  @IsNotEmpty()
  @IsString()
  test: string;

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
  @IsEnum(['pending', 'completed', 'cancelled'])
  status?: 'pending' | 'completed' | 'cancelled';
}
