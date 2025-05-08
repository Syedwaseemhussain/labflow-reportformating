// create-global-test.dto.ts
import { IsString, IsNumber, IsOptional, IsBoolean } from 'class-validator';

export class CreateGlobalTestDto {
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
}
