import { IsString, IsNumber, IsOptional, IsBoolean } from 'class-validator';

export class CreateLabTestDto {
  @IsString()
  testName: string;

  @IsString()
  testCategory: string;

  @IsString()
  testType: string;

  @IsNumber()
  price: number;

  @IsOptional()
  @IsString()
  timeRequired?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  instructions?: string;

  @IsOptional()
  parameters?: any[]; // or define shape if needed

}
