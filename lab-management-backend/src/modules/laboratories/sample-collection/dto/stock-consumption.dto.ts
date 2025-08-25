// src/modules/inventory/stock-consumption/dto/create-stock-consumption.dto.ts
import { IsMongoId, IsString, IsInt, IsIn, IsOptional, IsDateString } from 'class-validator';

export class CreateStockConsumptionDto {

  @IsMongoId()
  batchId: string;

  @IsMongoId()
  @IsOptional()
  itemId: string;

  @IsInt()
  quantity: number;

  @IsOptional()
  @IsString()
  unit: string;

  @IsOptional()
  @IsMongoId()
  sampleCollectionId?: string;

  @IsOptional()
  @IsMongoId()
  patientId?: string;

  @IsOptional()
  @IsMongoId()
  testId?: string;

  @IsString()
  @IsIn(['sample-collection', 'test-perform', 'retest', 'quick-consume', 'manual'])
  phase: string;  // <--- required, always send from FE/backend logi

  @IsOptional()
  @IsMongoId()
  consumedBy: string;

  @IsOptional()
  @IsDateString()
  consumptionDate: string;

  @IsOptional()
  @IsString()
  reason?: string;

  @IsOptional()
  @IsMongoId()
  issuanceId?: string;
}
