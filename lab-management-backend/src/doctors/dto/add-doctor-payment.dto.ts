import { IsString, IsNumber, IsOptional, IsEnum } from 'class-validator';

export class AddDoctorPaymentDto {
  @IsString()
  doctorId: string;

  @IsNumber()
  amount: number;

  @IsEnum(['Cash', 'Bank', 'EasyPaisa', 'Jazz Cash'], {
    message: 'Payment method must be Cash, Bank, EasyPaisa, or Jazz Cash',
  })
  paymentMethod: 'Cash' | 'Bank' | 'EasyPaisa' | 'Jazz Cash';

  @IsOptional()
  @IsString()
  notes?: string;
}
