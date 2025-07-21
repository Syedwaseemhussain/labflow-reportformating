import { IsMongoId, IsString, IsNotEmpty, IsNumber, IsDateString, IsOptional } from 'class-validator';

export class CreateLabActiveStockDto {
  @IsMongoId()
  @IsNotEmpty()
  itemId: string;

  @IsMongoId()
  @IsNotEmpty()
  batchId: string;

  @IsNumber()
  @IsNotEmpty()
  quantity: number;

  @IsString()
  @IsNotEmpty()
  unit: string;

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
