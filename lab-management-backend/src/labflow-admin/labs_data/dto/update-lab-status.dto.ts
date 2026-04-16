import { IsIn, IsNotEmpty, IsString } from 'class-validator';

export class UpdateLabStatusDto {
  @IsIn(['Active', 'Suspended', 'Inactive', 'SubscriptionExpired'], {
    message: 'Status must be one of: Active, Suspended, Inactive, SubscriptionExpired',
  })
  @IsNotEmpty()
  status: string;

  @IsString()
  @IsNotEmpty({ message: 'Reason is required when changing lab status' })
  reason: string;
}
