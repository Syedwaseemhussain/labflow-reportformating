import { IsEmail, IsEnum, IsOptional, MinLength, Matches } from 'class-validator';

export enum UserStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive'
}
export enum ThemePreference {
  LIGHT = 'light',
  DARK = 'dark',
  SYSTEM = 'system'
}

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
  jobTitle?: string;

  @IsOptional()
  department?: string;


  @IsOptional()
  @IsEnum(UserStatus, { message: "Status must be active or inactive" })
  status?: UserStatus;

  @IsOptional()
  @IsEnum(ThemePreference, { message: "Theme must be light, dark, or system" })
  themePreference?: ThemePreference;
}
