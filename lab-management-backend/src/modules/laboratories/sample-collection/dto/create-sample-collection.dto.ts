// src/modules/laboratories/sample-collections/dto/create-sample-collection.dto.ts
import { Type } from 'class-transformer';
import { ValidateNested, IsArray, IsIn, IsMongoId, IsString, ArrayMinSize, IsOptional, IsDateString, IsInt } from 'class-validator';

export class ConsumptionInputDto {
  @IsMongoId()
  itemId: string;

  @IsMongoId()
  batchId: string;

  @IsInt()
  quantity: number;

  @IsString()
  unit: string;

  @IsString()
  batchNo: string;

  @IsString()
  @IsIn(['sample-collection', 'test-perform', 'retest'])
  phase: string;

  @IsMongoId()
  testId: string;



  @IsOptional()
  @IsString()
  size?: string;

  @IsOptional()
  @IsString()
  issuanceId?: string;



}

export class CreateSampleCollectionDto {
  @IsMongoId()
  patient: string;

  @IsDateString()
  collectionDate: string;

  @IsString()
  collectionTime: string;

  @IsString()
  @IsIn(["OPD", "Ward", "ICU", "Home", "Lab", "Other"])
  collectionSpot: string;

  @IsString()
  sampleType: string;

  @IsString()
  sampleNumber: string;

  @IsMongoId()
  collectedBy: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ConsumptionInputDto)
  consumptions: ConsumptionInputDto[];

  @IsArray()
  @IsMongoId({ each: true })
  testIds: string[];

  @IsArray()
  @IsMongoId({ each: true })
  patientTestIds: string[];


}
