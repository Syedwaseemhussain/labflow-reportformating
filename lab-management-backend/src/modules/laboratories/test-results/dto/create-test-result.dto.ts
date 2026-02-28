import {
  IsArray,
  IsMongoId,
  IsOptional,
  IsString,
  ValidateNested,
  IsEnum,
  IsBoolean,
  IsIn,
} from 'class-validator';
import { Type } from 'class-transformer';
import { CreateCultureResultDto } from './create-culture-result.dto';

export class AttachmentDto {
  @IsString()
  url: string;

  @IsEnum(['image', 'pdf'])
  type: 'image' | 'pdf';
}

class ParameterEntryDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  group?: string;

  @IsOptional()
  @IsString()
  value?: string;

  @IsOptional()
  @IsString()
  unit: string;

  @IsOptional()
  @IsString()
  normalRange: string;

  @IsOptional()
  @IsString()
  remarks?: string;

  @IsOptional()
  @IsIn(['text', 'number'])
  valueType?: 'text' | 'number';
}

export class CreateTestResultDto {
  @IsMongoId()
  test: string;

  @IsMongoId()
  patientTest: string;

  @IsMongoId()
  patient: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ParameterEntryDto)
  parameters?: ParameterEntryDto[];

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  findings?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AttachmentDto)
  attachments?: AttachmentDto[];

  @IsOptional()
  @IsBoolean()
  noInterpretationRequired?: boolean;

  @IsOptional()
  @IsString()
  doctorRemarks?: string;

  @IsOptional()
  @IsBoolean()
  printedOnly?: boolean;

  @IsOptional()
  @ValidateNested()
  @Type(() => CreateCultureResultDto)
  cultureData?: CreateCultureResultDto;
}
