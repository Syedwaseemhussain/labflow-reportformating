// dto/get-invoices.dto.ts

import { IsOptional, IsString, IsNumberString } from "class-validator";

export class GetInvoicesDto {

    @IsOptional()
    @IsString()
    cursor?: string;

    @IsOptional()
    @IsNumberString()
    limit?: number;

    @IsOptional()
    @IsString()
    status?: string;

    @IsOptional()
    @IsString()
    paymentStatus?: string;

    @IsOptional()
    @IsString()
    startDate?: string;

    @IsOptional()
    @IsString()
    endDate?: string;

    @IsOptional()
    @IsString()
    search?: string;

}