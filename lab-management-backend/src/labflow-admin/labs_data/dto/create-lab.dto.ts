import { BillingCycle, BillingPlan, BillingStatus } from '@/labflow-admin/labflow-billing/enums/billing.enums';
import { IsString, IsEmail, IsOptional, IsArray, IsEnum, IsNumber, IsDateString, IsIn } from 'class-validator';
import { Type } from 'class-transformer'; 

export class CreateLabDTO {
    @IsString()
    name: string;   // owner name

    @IsEmail()
    email: string;  // owner

    @IsString()
    password: string;

    @IsOptional()
    @IsString()
    mobile?: string;

    @IsString()
    labName: string;

    @IsArray()
    departments: string[];

    @IsEnum(BillingPlan)
    plan: BillingPlan;

    @IsOptional()
    @IsEnum(BillingCycle)
    billingCycle?: BillingCycle; // empty if Trial

    @IsEnum(BillingStatus)
    status: BillingStatus;

    @IsOptional()
    @IsDateString()
    trialEndsAt?: string; // ISO string from frontend

    @IsOptional()
    @IsIn(['percentage', 'fixed'])
    discountType?: 'percentage' | 'fixed';

    @IsOptional()
    @Type(() => Number) 
    @IsNumber()
    discountValue?: number;

    @IsOptional()
    @IsString()
    discountReason?: string;

    @IsOptional()
    @IsString()
    discountCode?: string;
}


