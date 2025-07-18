import { IsString, IsNumber, IsOptional, IsBoolean, IsArray, ValidateNested, IsObject } from 'class-validator';
import { Type } from 'class-transformer';

class InventoryItemDto {
  @IsString()
  itemId: string;

  @IsNumber()
  quantity: number;

  @IsOptional()
  @IsNumber()
  quantityPerTest?: number; // For reagents
}

class ParameterDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  unit?: string;

  @IsOptional()
  @IsString()
  normalRange?: string;

  @IsOptional()
  @IsString()
  valueType?: string;
}

export class CreateLabTestDto {
  @IsString()
  testName: string;

  @IsArray()
  @IsOptional()
  @IsString({ each: true })
  shortNames?: string[];

  @IsString()
  testCategory: string;

  @IsString()
  testType: string;

  @IsNumber()
  price: number;

  @IsOptional()
  @IsString()
  timeRequired?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  instructions?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  aliases?: string[];

  @IsOptional()
  parameters?: any[]; // or define shape if needed

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => InventoryItemDto)
  requiredInventory?: InventoryItemDto[];
}
