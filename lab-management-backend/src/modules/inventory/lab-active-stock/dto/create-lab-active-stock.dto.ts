import { IsMongoId, IsString, IsNotEmpty, IsNumber, Min, IsInt, IsDateString, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateLabActiveStockDto {
  @IsMongoId()
  @IsNotEmpty()
  itemId: string;

  @IsMongoId()
  @IsNotEmpty()
  batchId: string;

  // number of containers/units issued (depending on entryMode)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantity: number;

  @IsString()
  @IsNotEmpty()
  unit: string;

  @Type(() => Number)
  @IsNumber()
  @IsNotEmpty()
  size: number;

  @Type(() => Number)
  @IsNumber()
  @IsNotEmpty()
  volumeIssued: number;

  @IsString()
  @IsOptional()
  issuedTo?: string;

  @IsString()
  @IsOptional()
  issuedBy?: string;

  @IsDateString()
  @IsNotEmpty()
  receivedDate: string;

  @IsDateString()
  @IsOptional()
  expiryDate?: string;

  // ADD if approval logic required:
  @IsString()
  @IsOptional()
  status?: 'pending' | 'approved' | 'rejected';

  @IsMongoId()
  @IsOptional()
  approvedBy?: string;

  @IsDateString()
  @IsOptional()
  approvedAt?: string;
}
