import { IsString, IsNumber, IsOptional, IsBoolean, IsArray } from 'class-validator';

export class CreateLabTestDto {
  @IsString()
  testName: string;

  @IsArray()
  @IsOptional()
  shortNames?: string[];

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
    @IsArray()
    @IsString({ each: true })
    aliases?: string[];

  @IsOptional()
  parameters?: any[]; // or define shape if needed

}
