import {
    IsString,
    IsNumber,
    IsEmail,
    IsOptional,
    IsEnum,
    IsObject,
    Min,
    IsMongoId,
    IsNotEmpty,
    ValidateNested
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BillingPlan, BillingCycle } from '../enums/billing.enums';

class BillingAddressDto {
    @ApiProperty()
    @IsString()
    @IsNotEmpty()
    street: string;

    @ApiProperty()
    @IsString()
    @IsNotEmpty()
    city: string;

    @ApiProperty()
    @IsString()
    @IsNotEmpty()
    state: string;

    @ApiProperty()
    @IsString()
    @IsNotEmpty()
    country: string;

    @ApiProperty()
    @IsString()
    @IsNotEmpty()
    zipCode: string;
}

class DiscountDto {
    @ApiProperty()
    @IsNumber()
    @Min(0)
    amount: number;

    @ApiProperty()
    @IsString()
    @IsNotEmpty()
    reason: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    couponCode?: string;
}

export class CreateBillingDto {
    @ApiProperty({
        description: 'Existing Lab ID from database',
        example: '507f1f77bcf86cd799439011'
    })
    @IsMongoId()
    @IsNotEmpty()
    labId: string; // ✅ ADDED: Existing lab reference

    @ApiProperty({
        enum: BillingPlan,
        example: BillingPlan.PREMIUM
    })
    @IsEnum(BillingPlan)
    plan: BillingPlan;

    @ApiProperty({
        enum: BillingCycle,
        example: BillingCycle.MONTHLY
    })
    @IsEnum(BillingCycle)
    billingCycle: BillingCycle;

    @ApiPropertyOptional({ type: BillingAddressDto })
    @IsOptional()
    @ValidateNested()
    @Type(() => BillingAddressDto)
    billingAddress?: BillingAddressDto;

    @ApiPropertyOptional({
        description: 'Tax amount in USD',
        minimum: 0,
        example: 29.9
    })
    @IsOptional()
    @IsNumber()
    @Min(0)
    taxAmount?: number;

    @ApiPropertyOptional({ type: DiscountDto })
    @IsOptional()
    @ValidateNested()
    @Type(() => DiscountDto)
    discount?: DiscountDto;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    notes?: string;
}