import { IsEnum, IsMongoId, IsNumber, IsOptional, IsString, Min } from "class-validator";
import { BillingCycle, BillingPlan } from "../enums/billing.enums";

export class GenerateInvoiceDto {
    @IsMongoId()
    labId: string;

    @IsMongoId()
    billingId: string;

    @IsEnum(BillingPlan)
    plan: BillingPlan;

    @IsNumber()
    @Min(0)
    planPrice: number;

    @IsEnum(BillingCycle)
    billingCycle: BillingCycle;

    @IsNumber()
    @Min(0)
    amount: number;

    @IsString()
    nextBillingDate: string;

    @IsOptional()
    manualDiscount?: {
        type: 'percentage' | 'fixed';
        value: number;
        reason?: string;
    };

    @IsOptional()
    cycleDiscount?: {
        type: 'percentage';
        value: number;
        reason?: string;
    };
}