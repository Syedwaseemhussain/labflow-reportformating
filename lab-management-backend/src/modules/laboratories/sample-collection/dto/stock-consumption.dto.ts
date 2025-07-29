// src/modules/inventory/stock-consumption/dto/create-stock-consumption.dto.ts
import { IsMongoId, IsString, IsInt, IsOptional, IsDateString } from 'class-validator';

export class CreateStockConsumptionDto {
  @IsMongoId()
  labId: string;

  @IsMongoId()
  batchId: string;

  @IsMongoId()
  itemId: string;

  @IsString()
  size: string;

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

  @IsMongoId()
  consumedBy: string;

  @IsDateString()
  consumptionDate: string;
}
