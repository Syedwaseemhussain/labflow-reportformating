// src/settings/dto/update-settings.dto.ts

import { IsOptional, IsString, IsIn, IsNumber, IsArray, IsBoolean } from 'class-validator';

export class UpdateSettingsDto {
  @IsOptional()
  @IsString()
  @IsIn(['PKR', 'USD', 'EUR', 'SAR'])
  currency?: string;

  @IsOptional()
  @IsString()
  @IsIn([
    'DD/MM/YYYY',
    'MM/DD/YYYY',
    'YYYY-MM-DD',
    'D-MMM-YYYY',        // ✅ 6-May-2025
    'MMM D, YYYY'        // ✅ May 6, 2025
  ])
  dateFormat?: string;

  @IsOptional()
  @IsString()
  @IsIn(['12hr', '24hr'])
  timeFormat?: string;

  @IsOptional()
  @IsString()
  language?: string;

  @IsOptional()
  @IsString()
  invoiceFooter?: string;

  @IsOptional()
  @IsNumber()
  roundingPrecision?: number;

  @IsOptional()
  @IsNumber()
  reportDecimalPlaces?: number;

  @IsOptional()
  @IsString()
  timezone?: string;

  @IsOptional()
  @IsString()
  @IsIn(['light', 'dark', 'system'])
  themePreference?: 'light' | 'dark' | 'system';

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  operationalCategories?: string[];


  @IsOptional()
  @IsBoolean()
  settingsCompleted?: boolean;

  @IsOptional()
  @IsBoolean()
  inventoryEnabled?: boolean;

  @IsOptional()
  @IsString()
  @IsIn(['advanced', 'basic', 'disabled'])
  sampleCollectionMode?: 'advanced' | 'basic' | 'disabled';

  @IsOptional()
  @IsBoolean()
  requireReportApproval?: boolean;

  @IsOptional()
  @IsBoolean()
  allowEditingAfterApproval?: boolean;






}
