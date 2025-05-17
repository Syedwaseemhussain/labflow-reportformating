import { IsEmail, IsEnum, IsOptional, MinLength, Matches  } from 'class-validator';

export class UpdateUserDto {
  @IsOptional()
  name?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @Matches(/^03\d{9}$/, { message: 'Mobile number must be in format 03XXXXXXXXX' })
  mobile?: string;

  @IsOptional()
  @MinLength(6)
  password?: string;

  @IsOptional()
  role?: string;

  @IsOptional()
    @IsEnum(['active', 'inactive'])
    status?: 'active' | 'inactive';

  @IsOptional()
  @IsEnum(['light', 'dark', 'system'])
  themePreference?: string;

}
