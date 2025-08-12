import {IsString, IsNumber, IsOptional, IsBoolean, IsArray,ValidateNested,IsMongoId,
    MaxLength, Min,IsIn, MinLength, } from 'class-validator';
import { Type } from 'class-transformer';

// ===== INVENTORY DTO =====
export class RequiredInventoryDto {
  @IsMongoId()
  itemId: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0.001)
  quantity: number;

  @IsOptional()
  @IsString()
  unit?: string;

  @IsString()
  phase: 'sample-collection' | 'test-perform' | 'result-verification';
}

// ===== PARAMETER DTO =====
export class TestParameterDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  unit?: string;

  @IsOptional()
  @IsString()
  normalRange?: string;

  @IsString()
  valueType: 'number' | 'text' | 'boolean';
}

// ===== MAIN DTO =====
export class CreateLabTestDto {
  @IsString()
  @MaxLength(100)
  testName: string;

  @IsArray()
  @IsOptional()
  @IsString({ each: true })
  shortNames?: string[];

  @IsString()
  @MinLength(1)
  testCategory: string;

  @IsString()
  @MaxLength(50)
  testType: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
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
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TestParameterDto)
  parameters?: TestParameterDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RequiredInventoryDto)
  requiredInventory?: RequiredInventoryDto[];
}
