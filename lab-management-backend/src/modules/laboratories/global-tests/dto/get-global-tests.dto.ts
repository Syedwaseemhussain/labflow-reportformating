import { IsOptional, IsString, IsNumber, IsBoolean, IsArray } from 'class-validator';
import { Type } from "class-transformer";

export class GetGlobalTestsDto {
    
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
}