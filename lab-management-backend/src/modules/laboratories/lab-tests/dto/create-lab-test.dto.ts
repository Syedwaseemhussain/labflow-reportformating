import {
  IsString, IsNumber, IsOptional, IsBoolean, IsArray, ValidateNested, IsMongoId,
  MaxLength, Min, IsIn, MinLength,
} from 'class-validator';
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
  @IsIn(['sample-collection', 'test-perform', 'result-verification'])
  phase: 'sample-collection' | 'test-perform' | 'result-verification';
}

// ===== ANTIBIOTIC PANEL DTO =====
export class AntibioticPanelItemDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  category?: string;   // keep simple string

  @IsOptional()
  @IsString()
  brandName?: string;

  @IsOptional()
  @IsString()
  route?: string;
}

export class ProtocolDefaultsDto {
  @IsOptional()
  @IsString()
  conditions?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  incubationTemp?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  incubationHours?: number;

  @IsOptional()
  @IsString()
  media?: string;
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
  @IsIn(['number', 'text', 'boolean', 'qualitative', 'titer', 'grading', 'categorical', 'dropdown'])
  valueType: 'number' | 'text' | 'boolean' | 'qualitative' | 'titer' | 'grading' | 'categorical' | 'dropdown';

  // ✅ Extra range fields
  @IsOptional()
  @IsString()
  min?: string;

  @IsOptional()
  @IsString()
  max?: string;

  @IsOptional()
  @IsString()
  maleMin?: string;

  @IsOptional()
  @IsString()
  maleMax?: string;

  @IsOptional()
  @IsString()
  femaleMin?: string;

  @IsOptional()
  @IsString()
  femaleMax?: string;

  // ✅ Group field add karo
  @IsOptional()
  @IsString()
  @MaxLength(100)
  group?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  options?: string[];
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

  //----- Culture ----

  @IsOptional()
  @IsBoolean()
  isCultureTest?: boolean;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AntibioticPanelItemDto)
  antibioticPanel?: AntibioticPanelItemDto[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  specimenTypes?: string[];

  @IsOptional()
  @ValidateNested()
  @Type(() => ProtocolDefaultsDto)
  protocolDefaults?: ProtocolDefaultsDto;
  //--------------

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RequiredInventoryDto)
  requiredInventory?: RequiredInventoryDto[];

  @IsOptional()
  @IsBoolean()
  hasClinicalInterpretation?: boolean;

  @IsOptional()
  @IsString()
  clinicalInterpretationHtml?: string;

  @IsOptional()
  @IsBoolean()
  showGraph?: boolean;
}
