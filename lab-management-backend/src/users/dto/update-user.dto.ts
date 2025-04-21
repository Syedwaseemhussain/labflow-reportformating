import { IsEmail, IsEnum, IsOptional, MinLength,  } from 'class-validator';

export class UpdateUserDto {
  @IsOptional()
  name?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @MinLength(6)
  password?: string;

  @IsOptional()
  @IsEnum(['receptionist', 'technician', 'manager', 'owner', 'guest'])
  role?: string;

  @IsOptional()
  @IsEnum(['active', 'inactive'])
  status?: string;
}
