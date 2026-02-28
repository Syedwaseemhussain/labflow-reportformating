// dto/create-culture-result.dto.ts
import {
    IsBoolean, IsString, IsArray, IsOptional,
    IsEnum, IsNumber, ValidateNested, ValidateIf
} from "class-validator";
import { Type } from "class-transformer";

export enum CultureMethod {
    DISK = "disk_diffusion",
    MIC = "mic",
}

export enum SensitivityResult {
    S = "S",
    I = "I",
    R = "R",
}

export enum IncubationCondition {
    AEROBIC = "aerobic",
    ANAEROBIC = "anaerobic",
    BOTH = "both",
}

class AntibioticResultDto {
    @IsString()
    name: string;

    @IsEnum(CultureMethod)
    method: CultureMethod;

    @IsEnum(SensitivityResult)
    result: SensitivityResult;

    @IsOptional()
    @IsString()
    micValue?: string;

    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    zone?: number;
}

class CultureOrganismDto {
    @IsString()
    name: string;

    @IsOptional()
    @IsString()
    colonyCount?: string;

    @IsOptional()
    @IsString()
    gramStain?: string;

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => AntibioticResultDto)
    antibiotics: AntibioticResultDto[];
}

export class CreateCultureResultDto {
    @IsString()
    specimenType: string;

    @IsBoolean()
    noGrowth: boolean;

    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    incubationHours?: number;

    @IsOptional()
    @IsEnum(IncubationCondition)
    incubationCondition?: IncubationCondition;

    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    temperature?: number;

    @IsOptional()
    @IsString()
    gramStainPreliminary?: string;

    @IsOptional()
    @IsString()
    remarks?: string;

    @ValidateIf(o => !o.noGrowth)
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CultureOrganismDto)
    organisms: CultureOrganismDto[];
}