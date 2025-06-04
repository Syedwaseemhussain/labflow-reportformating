// src/users/dto/reset-password.dto.ts
import { IsEmail, IsNotEmpty, Length } from 'class-validator';

export class ResetPasswordDto {
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsNotEmpty()
  @Length(6, 6)
  otp: string;

  @IsNotEmpty()
   @Length(6, 64)
  newPassword: string;
}
