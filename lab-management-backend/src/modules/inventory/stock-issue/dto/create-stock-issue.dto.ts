import { IsMongoId, IsString, IsNotEmpty, IsNumber, IsDateString, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateStockIssueDto {
  @IsMongoId()
  @IsNotEmpty()
  batchId: string;

  @IsMongoId()
  @IsNotEmpty()
  itemId: string;

  @IsString()
  @IsNotEmpty()
  size: string;

  @Type(() => Number)
  @IsNumber()
  quantity: number;

  @IsString()
  unit: string;

  @IsString()
  @IsNotEmpty()
  issuedTo: string;

  @IsMongoId()
  @IsNotEmpty()
  issuedBy: string;

  @IsNotEmpty()
  @IsDateString()
  issueDate: string;

  @IsNotEmpty()
  @IsDateString()
  expiryDate: string;

  @IsOptional()
  @IsString()
  remarks?: string;

  @IsOptional()
  @IsString()
  entryMode?: "total" | "boxes";

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  numberOfBoxes?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  unitsPerBox?: number;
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
