import { IsOptional, IsString, IsNumberString, IsIn, IsDateString } from 'class-validator';

export class AuditLogQueryDto {
  @IsOptional()
  @IsNumberString()
  page?: string;

  @IsOptional()
  @IsNumberString()
  limit?: string;

  @IsOptional()
  @IsString()
  labId?: string;

  @IsOptional()
  @IsIn([
    'LAB_STATUS_CHANGE',
    'BILLING_CHANGE',
    'PLAN_CHANGE',
    'LAB_CREATED',
    'LAB_DELETED',
  ])
  action?: string;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;
}
