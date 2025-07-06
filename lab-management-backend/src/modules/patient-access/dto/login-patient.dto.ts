import { IsNotEmpty, IsString } from 'class-validator';

export class LoginPatientDto {
  @IsNotEmpty()
  @IsString()
  patientId: string;

  @IsNotEmpty()
  @IsString()
  pin: string;
}
