import {
  IsString,
  IsOptional,
  IsNotEmpty,
  IsEmail,
  Matches,
  IsDate,
  IsMobilePhone,
  IsBoolean,
  ValidateIf,
  IsNumber,
  Min, Max,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateDoctorDto {

  @IsString()
  @IsNotEmpty()
  doctorName: string;

  @IsString()
  specialization: string;

  @IsString()
  @IsNotEmpty()
  @IsMobilePhone()
  mobile_number: string;

  @IsString()
  hospital: string;

  @IsNumber()
  @IsOptional()
  @Min(0)
  @Max(100)
  commission?: number;

  @IsOptional()
    @IsString()
    normalizedFullName?: string;




}
