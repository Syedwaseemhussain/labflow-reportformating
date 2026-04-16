import { IsDateString, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class LabStatsQueryDto {
  @IsDateString()
  @IsNotEmpty()
  startDate: string;

  @IsDateString()
  @IsNotEmpty()
  endDate: string;

  @IsOptional()
  @IsString()
  timezone?: string;
}
