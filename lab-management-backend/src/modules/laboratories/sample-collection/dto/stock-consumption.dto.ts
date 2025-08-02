// src/modules/inventory/stock-consumption/dto/create-stock-consumption.dto.ts
import { IsMongoId, IsString, IsInt, IsIn, IsOptional, IsDateString } from 'class-validator';

export class CreateStockConsumptionDto {

  @IsMongoId()
  batchId: string;

  @IsMongoId()
  itemId: string;

  @IsInt()
  quantity: number;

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
  @IsIn(['sample-collection', 'test-perform', 'retest'])
  phase: string;  // <--- required, always send from FE/backend logi

  @IsMongoId()
  consumedBy: string;

  @IsDateString()
  consumptionDate: string;
}
