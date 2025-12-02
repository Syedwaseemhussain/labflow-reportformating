import { IsOptional, IsString } from 'class-validator';

export class UpdateCompanySettingsDto {
    @IsString()
    @IsOptional()
    companyName?: string;

    @IsString()
    @IsOptional()
    companyAddress?: string;

    @IsString()
    @IsOptional()
    companyCity?: string;

    @IsString()
    @IsOptional()
    companyPhone?: string;

    @IsString()
    @IsOptional()
    companyEmail: string;

    @IsString()
    @IsOptional()
    companyLogo?: string;
}
