// src/users/dto/create-staff.dto.ts

import { IsEmail, IsEnum, IsNotEmpty, MinLength, IsMobilePhone } from 'class-validator';

export class CreateStaffDto {
  @IsNotEmpty()
  name: string;

  @IsEmail()
  email: string;

  @MinLength(6)
  password: string;

  @IsNotEmpty()
  @IsMobilePhone('en-PK', {}, { message: 'Invalid Pakistani mobile number' })
  mobile: string;

  @IsEnum(["owner", "manager", "technician", "receptionist", "guest"])
  role: string;

  @IsEnum(["active", "inactive"])
  status: string;
}
