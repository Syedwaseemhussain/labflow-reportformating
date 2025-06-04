// src/users/dto/create-staff.dto.ts

import { IsEmail, IsEnum, IsNotEmpty, MinLength, IsMobilePhone, IsMongoId  } from 'class-validator';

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

   @IsNotEmpty()
   @IsMongoId()
  role: string;

  @IsEnum(["active", "inactive"])
   status?: 'active' | 'inactive';
}
