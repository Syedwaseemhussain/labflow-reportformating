import { IsString, IsOptional, IsNumber, IsIn, IsNotEmpty, IsArray } from 'class-validator';

export class CreateTestDto {

  @IsString()
  @IsNotEmpty()
  labId: string;

  @IsString()
  name: string;

  @IsString()
  @IsNotEmpty()
   canonicalName?: string;

  @IsString()
  category: string;

  @IsOptional()
  @IsString()
  @IsIn(['Pathology', 'Radiology']) // Optional: strict validation
  department?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsNumber()
  price: number;

  @IsOptional()
    @IsString() // ✅ Add this
    timeRequired?: string;

 @IsOptional()
 @IsArray()
 ranges?: any[]; // or a defined type if strict



}
