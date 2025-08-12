import { IsString,  IsNotEmpty,  IsInt, Min, IsOptional, IsEnum, IsMongoId,} from 'class-validator';
import { Transform, Type } from 'class-transformer';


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

  @IsInt()
  @Min(0)
  @IsOptional()
  quantity?: number; // Optional, default 0

  @IsInt()
  @Min(1)
  @IsOptional()
  lowStockThreshold?: number; // Optional, default 5

  @IsString()
  @IsOptional()
  defaultEntryMode?: string;


  @IsString()
  @IsNotEmpty()
  unit?: string;

  @IsString()
  @IsNotEmpty()
  purchasedAs?: string;
}
