// src/modules/inventory/stock-issue/dto/reject-stock-issue.dto.ts
import { IsOptional, IsString, IsNumber } from "class-validator";

export class RejectStockIssueDto {
  @IsOptional()
  @IsString()
  remarks?: string;

  @IsOptional()
  @IsString()
  issueType?: string; // e.g. 'damaged', 'expired', etc.

  @IsOptional()
  @IsNumber()
  quantity?: number; // If you want partial rejection, else omit
}
