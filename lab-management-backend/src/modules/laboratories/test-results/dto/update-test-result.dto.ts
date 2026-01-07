// update-test-result.dto.ts
import { IsString, IsOptional, IsMongoId, IsArray, ValidateNested, IsEnum, IsBoolean, IsIn } from 'class-validator';
import { Type } from 'class-transformer';

export class ParameterEntryDto {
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
  unit?: string;

  @IsOptional()
  @IsString()
  normalRange?: string;

  @IsOptional()
  @IsString()
  remarks?: string;

  @IsOptional()
  @IsIn(['text', 'number'])
  valueType?: 'text' | 'number';
}

export class AttachmentDto {
  @IsString()
  url: string;

  @IsEnum(['image', 'pdf'])
  type: 'image' | 'pdf';
}

export class UpdateTestResultDto {
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ParameterEntryDto)
  parameters?: ParameterEntryDto[];

  @IsOptional()
  @IsString()
  doctorRemarks?: string;

  @IsOptional()
  @IsString()
  findings?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AttachmentDto)
  attachments?: AttachmentDto[];

  @IsOptional()
  @IsMongoId()
  reportedBy?: string;

  @IsOptional()
  @IsBoolean()
  printedOnly?: boolean;
}
