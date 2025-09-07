import { Type } from 'class-transformer';
import { ValidateNested, IsArray, IsMongoId, IsString, IsOptional, IsInt } from 'class-validator';

export class TestPerformConsumptionInputDto {
  @IsMongoId()
  itemId: string;

  @IsMongoId()
  batchId: string;

  @IsMongoId()
  patientTestId: string;

  @IsString()
  unit: string;

  @IsString()
  batchNo: string;

  @IsInt()
  quantity: number; // For regular items (count)

  @IsOptional()
  @IsInt()
  volumeConsumed?: number;     // For reagents (mls, etc)

  @IsString()
  phase: string; // Always "test-perform"

  @IsMongoId()
  testId: string; // Corrected to singular, not testIds!

  @IsOptional()
  @IsMongoId()
  issuanceId?: string;

  
}

export class ConsumeTestPerformDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TestPerformConsumptionInputDto)
  consumptions: TestPerformConsumptionInputDto[];
}
