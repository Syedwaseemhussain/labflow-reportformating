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
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateDoctorDto {

  @IsString()
  @IsNotEmpty()
  labId?: string;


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
  commission?: number;

  @IsOptional()
    @IsString()
    normalizedFullName?: string;



  @IsString()
  @IsNotEmpty()
  labShortCode: string;
}
