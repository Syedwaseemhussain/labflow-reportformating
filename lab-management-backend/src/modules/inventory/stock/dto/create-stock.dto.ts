import { 
  IsEnum, IsString, IsNotEmpty, IsOptional, Min,
  IsNumber, IsDateString, IsMongoId, ValidateIf, Validate, ValidatorConstraint, ValidatorConstraintInterface, ValidationArguments
} from 'class-validator';
import { Type } from 'class-transformer';


export class CreateStockDto {
  @IsMongoId()
  @IsNotEmpty()
  itemId: string;

  @IsNotEmpty()
  batchNumber: string;

  @Type(() => Number)
  @IsNumber({}, { message: 'Quantity must be a number' })
  @Min(1)
  quantity: number;

  @IsEnum(['total', 'boxes', 'bottles', 'kits'], {
      message: 'Entry mode must be one of: total, boxes, bottles, kits'
  })
  entryMode: 'total' | 'boxes' | 'bottles' | 'kits' = 'total';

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
  @Min(0)
  size?: number;




  @ValidateIf(o => o.entryMode === 'bottles')
  @IsNumber({}, { message: 'Volume per bottle must be a number' })
  @IsNotEmpty()
  volumePerBottle?: number;

  @ValidateIf(o => o.entryMode === 'bottles')
  @IsNumber({}, { message: 'Number of bottles must be a number' })
  @IsNotEmpty()
  numberOfBottles?: number;

  @ValidateIf(o => o.entryMode === 'kits')
  @IsNumber({}, { message: 'Number of kits must be a number' })
  @IsNotEmpty()
  numberOfKits?: number;

  @ValidateIf(o => o.entryMode === 'kits')
  @IsNumber({}, { message: 'Tests per kit must be a number' })
  @IsNotEmpty()
  testsPerKit?: number;

  @ValidateIf(o => o.entryMode === 'boxes')
  @IsNumber({}, { message: 'Number of boxes must be a number' })
  @IsNotEmpty()
  numberOfBoxes?: number;

  @ValidateIf(o => o.entryMode === 'boxes')
  @IsNumber({}, { message: 'Units per box must be a number' })
  @IsNotEmpty()
  unitsPerBox?: number;
}
