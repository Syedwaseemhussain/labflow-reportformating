import {
  IsArray,
  IsMongoId,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

class ParameterEntryDto {
  @IsString()
  name: string;

  @IsString()
  value: string;

  @IsOptional()
  @IsString()
  unit: string;

  @IsOptional()
  @IsString()
  normalRange: string;

  @IsOptional()
  @IsString()
  remarks?: string;


}

export class CreateTestResultDto {
  @IsMongoId()
  test: string;

  @IsMongoId()
  patientTest: string;

  @IsMongoId()
  patient: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ParameterEntryDto)
  parameters: ParameterEntryDto[];

  @IsOptional()
  @IsString()
  status?: string;




}
