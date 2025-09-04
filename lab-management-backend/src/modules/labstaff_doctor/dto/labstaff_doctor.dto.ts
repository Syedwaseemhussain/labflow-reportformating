import { IsString, IsOptional, IsArray, IsBoolean, IsEmail } from "class-validator";

export class CreateLabStaffDoctorDto {
  @IsString()
  name: string;

  @IsArray()
  qualification: string[];

  @IsOptional()
  @IsString()
  pmdcNumber?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsBoolean()
  showOnReport: boolean;
}

export class UpdateLabStaffDoctorDto extends CreateLabStaffDoctorDto {}
