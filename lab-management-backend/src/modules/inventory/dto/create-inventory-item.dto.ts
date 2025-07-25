import {
  IsString,
  IsNotEmpty,
  IsInt,
  Min,
  IsOptional,
  IsEnum,
  IsMongoId,
} from 'class-validator';

export class CreateInventoryItemDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  type: string;

  @IsString()
  @IsNotEmpty()
  category: string;

  @IsString()
  @IsOptional()
  color?: string;

  @IsString()
  @IsOptional()
  itemId?: string; // Usually generated on backend, so optional

  @IsInt()
  @Min(0)
  @IsOptional()
  quantity?: number; // Optional, default 0

  @IsInt()
  @Min(1)
  @IsOptional()
  lowStockThreshold?: number; // Optional, default 5

  @IsEnum(['pieces', 'boxes', 'packs', 'bottles', 'vials', 'units'])
  @IsOptional()
  defaultEntryMode?: 'pieces' | 'boxes' | 'packs' | 'bottles' | 'vials' | 'units';


  @IsString()
  @IsNotEmpty()
  unit?: string;
}
