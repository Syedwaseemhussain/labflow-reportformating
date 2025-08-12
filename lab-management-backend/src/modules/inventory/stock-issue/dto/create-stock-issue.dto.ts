import { IsMongoId, IsString, IsIn, IsNotEmpty, IsNumber, IsDateString, IsOptional, Min, IsInt, ValidateIf } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateStockIssueDto {
  @IsMongoId()
  @IsNotEmpty()
  batchId: string;

  @IsMongoId()
  @IsNotEmpty()
  itemId: string;

 // number of containers (boxes/bottles/kits) OR total units
  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantity: number;

  // server will set from InventoryItem; keep optional in DTO
  @IsOptional()
  @IsString()
  unit: string;

  // who receives it (ward, dept, person)
  @IsString()
  @IsNotEmpty()
  issuedTo: string;

  @IsMongoId()
  @IsNotEmpty()
  issuedBy: string;

  @IsNotEmpty()
  @IsDateString()
  issueDate: string;

  @IsOptional()
  @IsString()
  remarks?: string;

  @IsOptional()
  @IsIn(['total', 'boxes', 'bottles', 'kits'])
  entryMode?: "total" | "boxes" | "bottles" | "kits";

  @Type(() => Number)
  @IsNumber()
  @IsNotEmpty()
  sizePerUnit?: number;

  // ---- boxes mode fields ----
  @ValidateIf(o => o.entryMode === 'boxes')
  @Type(() => Number)
  @IsInt()
  @Min(1)
  numberOfBoxes?: number;

  @ValidateIf(o => o.entryMode === 'boxes')
  @Type(() => Number)
  @IsInt()
  @Min(1)
  unitsPerBox?: number;

  // ---- bottles mode fields ----
  @ValidateIf(o => o.entryMode === 'bottles')
  @Type(() => Number)
  @IsInt()
  @Min(1)
  numberOfBottles?: number;

  @ValidateIf(o => o.entryMode === 'bottles')
  @Type(() => Number)
  @IsNumber()
  @Min(0.000001)
  volumePerBottle?: number;

  // ---- kits mode fields ----
  @ValidateIf(o => o.entryMode === 'kits')
  @Type(() => Number)
  @IsInt()
  @Min(1)
  numberOfKits?: number;

  @ValidateIf(o => o.entryMode === 'kits')
  @Type(() => Number)
  @IsInt()
  @Min(1)
  testsPerKit?: number;

}

// ------------------- CorrectionStockIssueDto ---------------------
export class AddIssuedStockCorrectionDto {
  @IsNotEmpty()
  @Type(() => Number)  // <<---- Important for transform
  @IsNumber()
  quantity: number;

  @IsNotEmpty()
  @IsString()
  unit: string;

  /*@IsNotEmpty()
  @IsString()
  name: string;*/

  @IsOptional()
  @IsString()
  remarks?: string;

  @IsOptional()
  @IsString()
  type?: string; // 'correction', 'adjustment'

  @IsOptional()
  @IsMongoId()
  correctedBy?: string; // User ID (optional if injected from auth)
}
