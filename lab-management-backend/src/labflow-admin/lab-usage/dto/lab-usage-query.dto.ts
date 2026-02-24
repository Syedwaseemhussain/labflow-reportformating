import { IsOptional, IsInt, Min, Max, IsString, IsIn } from 'class-validator';
import { Type } from 'class-transformer';

export class LabUsageQueryDto {
    @IsOptional()
    @IsString()
    labId?: string;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(100)
    limit?: number = 20;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(0)
    skip?: number = 0;

    @IsOptional()
    @IsIn(['storageMB', 'totalDocuments', 'calculatedAt'])
    sortBy?: 'storageMB' | 'totalDocuments' | 'calculatedAt' = 'storageMB';

    @IsOptional()
    @IsIn(['asc', 'desc'])
    sortOrder?: 'asc' | 'desc' = 'desc';
}