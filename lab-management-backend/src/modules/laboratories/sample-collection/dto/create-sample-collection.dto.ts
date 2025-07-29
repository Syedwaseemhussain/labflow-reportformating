// src/modules/laboratories/sample-collections/dto/create-sample-collection.dto.ts
import { IsMongoId, IsString, IsDateString, IsArray, IsOptional } from 'class-validator';

export class CreateSampleCollectionDto {

  @IsMongoId()
  patient: string;

  @IsDateString()
  collectionDate: string;

  @IsString()
  collectionTime: string;

  @IsString()
  sampleType: string;

  @IsString()
  sampleNumber: string;

  @IsMongoId()
  collectedBy: string;

  @IsOptional()
  @IsString()
  notes?: string;

  // Optionally allow initial consumptions to be attached
  @IsOptional()
  @IsArray()
  @IsMongoId({ each: true })
  stockConsumptions?: string[];  // IDs of StockConsumption created by service
}
