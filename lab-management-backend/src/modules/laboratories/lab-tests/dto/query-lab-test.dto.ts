// src/modules/laboratories/lab-tests/dto/query-lab-test.dto.ts
import { IsOptional, IsString, IsNumber, IsBoolean, IsArray } from 'class-validator';
import { Type } from 'class-transformer';

export class QueryLabTestDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsString()
  testType?: string;

  @IsOptional()
  @IsString()
  testCategory?: string;

  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  isActive?: boolean;

  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  isArchived?: boolean;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  page?: number = 1;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  limit?: number = 10;

  @IsOptional()
  @IsString()
  sortBy?: string = 'testName';

  @IsOptional()
  @IsString()
  sortOrder?: 'asc' | 'desc' = 'asc';

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  testTypes?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  testCategories?: string[];
}