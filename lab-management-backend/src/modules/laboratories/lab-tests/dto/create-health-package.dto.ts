import {
    IsString,
    IsOptional,
    IsArray,
    IsEnum,
    IsNumber,
    IsBoolean,
    Min,
    Max,
    ArrayMinSize,
    IsMongoId,
    MaxLength,
    MinLength,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

export class CreateHealthPackageDto {
    @IsString()
    @Transform(({ value }) => value?.trim())
    @MinLength(3)
    @MaxLength(200)
    name: string;

    @IsOptional()
    @IsString()
    @Transform(({ value }) => value?.trim())
    @MaxLength(1000)
    description?: string;

    @IsArray()
    @ArrayMinSize(1)
    @IsMongoId({ each: true })
    testIds: string[];

    @IsEnum(['percent', 'flat'])
    discountType: 'percent' | 'flat';

    @Type(() => Number)
    @IsNumber()
    @Min(0)
    discountValue: number;

    @IsOptional()
    @IsBoolean()
    isActive?: boolean;
}
