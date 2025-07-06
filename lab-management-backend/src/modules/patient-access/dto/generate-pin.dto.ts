// src/modules/patient-access/dto/generate-pin.dto.ts
import { IsNotEmpty, IsMongoId, IsOptional } from 'class-validator';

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
