import { PartialType } from '@nestjs/mapped-types';
import { CreateTestDto } from './create-test.dto';
import { IsOptional, IsString, IsIn } from 'class-validator';

export class UpdateTestDto extends PartialType(CreateTestDto) {
  @IsOptional()
  @IsString()
  @IsIn(['Pathology', 'Radiology'])
  readonly department?: 'Pathology' | 'Radiology';

  readonly name?: string;
  readonly category?: string;
  readonly price?: number;
  readonly timeRequired?: string;
  readonly instructions?: string;
  readonly isActive?: boolean;
  canonicalName?: string;

  readonly ranges?: Array<{
    parameterName: string;
    minValue: number | null;
    maxValue: number | null;
    unit: string;
  }>;
}
