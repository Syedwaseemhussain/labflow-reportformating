// src/inventory/dto/create-stock.dto.ts

import { IsEnum, IsString, IsNotEmpty, IsOptional, IsNumber, IsDateString, IsMongoId } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateStockDto  {
  @IsMongoId()
  @IsNotEmpty()
  itemId: string;

  @IsNotEmpty()
  batchNumber: string;

  @Type(() => Number)
  @IsNumber()
  quantity: number;

  @IsString()
  unit: string;

  @IsOptional()
  @IsString()
  size?: string;

  @IsNotEmpty()
  @IsDateString()
  expiryDate: string;

  @IsNotEmpty()
  @IsDateString()
  receivedDate: string;

  @IsOptional()
  @IsString()
  supplierName?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  volumePerContainer?: number;

  @IsEnum(['total','boxes'])
  @IsOptional()
  entryMode?: 'total'|'boxes';

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  numberOfBoxes?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  unitsPerBox?: number;
}
