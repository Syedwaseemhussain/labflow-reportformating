import { Type } from 'class-transformer';
import { ValidateNested, IsArray, IsMongoId, IsString, IsOptional, IsInt } from 'class-validator';

export class TestPerformConsumptionInputDto {
  @IsMongoId()
  itemId: string;

  @IsMongoId()
  batchId: string;

  @IsString()
  unit: string;

  @IsString()
  batchNo: string;

  @IsInt()
  quantity: number;

  @IsString()
  phase: string; // Always "test-perform"

  @IsMongoId()
  testId: string; // Corrected to singular, not testIds!
}

export class ConsumeTestPerformDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TestPerformConsumptionInputDto)
  consumptions: TestPerformConsumptionInputDto[];
}
