import { IsDateString, IsNotEmpty, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

export class AssignLabDto {
  @IsString()
  @IsNotEmpty()
  labId: string;

  @IsNumber()
  @Min(0)
  @Max(100)
  commissionRate: number;

  @IsDateString()
  @IsNotEmpty()
  startDate: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;
}
