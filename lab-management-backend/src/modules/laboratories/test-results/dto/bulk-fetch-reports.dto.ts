// src/modules/test-results/dto/bulk-fetch-reports.dto.ts
import { IsArray, IsMongoId, IsOptional, IsBoolean } from 'class-validator';

export class BulkFetchReportsDto {
    @IsArray()
    @IsMongoId({ each: true })
    reportIds: string[];

    @IsOptional()
    @IsBoolean()
    includePreviousResults?: boolean = true;

    @IsOptional()
    @IsBoolean()
    includePaymentInfo?: boolean = true;
}