import { IsString, IsArray, IsDateString, ValidateNested, IsOptional, IsNumber } from 'class-validator';
import { Type } from 'class-transformer';

class UsedInventoryItemDto {
  @IsString()
  inventoryId: string;

  @IsString()
  name: string;

  @IsNumber()
  quantityUsed: number;

  @IsString()
  unit: string;
}

export class CreateSampleCollectionDto {

  @IsString()
  patientTestId: string;

  @IsString()
  patientId: string;

  @IsString()
  patientName: string;

  @IsDateString()
  collectionDate: string;

  @IsString()
  collectionTime: string;

  @IsString()
  collectedBy: string;

  @IsString()
  sampleType: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UsedInventoryItemDto)
  itemsUsed: UsedInventoryItemDto[];

  @IsOptional()
  @IsString()
  notes?: string;
}
