// src/modules/patient-access/dto/generate-pin.dto.ts
import { IsNotEmpty, IsMongoId, IsOptional, ArrayMinSize, IsArray, ArrayMaxSize, IsString } from 'class-validator';

export class GeneratePinDto {
  @IsMongoId()
  @IsNotEmpty()
  patientId: string;

  @IsMongoId()
  @IsNotEmpty()
  labId: string;

  @IsMongoId()
  @IsOptional()
  invoiceId?: string;
}

export class BatchAccessPinsDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100) // Maximum 100 patient IDs at once
   @IsString({ each: true })
  patientIds: string[];
}
