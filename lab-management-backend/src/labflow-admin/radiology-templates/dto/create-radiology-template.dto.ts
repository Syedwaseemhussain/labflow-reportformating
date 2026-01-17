import { IsArray, IsEnum, IsNotEmpty, IsOptional, IsString } from "class-validator";

export enum RadiologyModality {
    XRAY = "XRAY",
    USG = "USG",
    CT = "CT",
    MRI = "MRI",
    MAMMOGRAPHY = "MAMMOGRAPHY",
    DEXA = "DEXA",
    FLUOROSCOPY = "FLUOROSCOPY",
    NUCLEAR_MEDICINE = "NUCLEAR_MEDICINE",
    PET_CT = "PET_CT",
}

export enum TemplateStatus {
    DRAFT = "DRAFT",
    ACTIVE = "ACTIVE",
    INACTIVE = "INACTIVE",
}


export class CreateRadiologyTemplateDto {
    @IsString()
    @IsNotEmpty()
    name: string;

    @IsEnum(RadiologyModality)
    modality: RadiologyModality;

    @IsOptional()
    @IsArray()
    suggestedTestNames: string[];

    @IsString()
    @IsNotEmpty()
    contentHtml: string;

    @IsEnum(TemplateStatus)
    status: TemplateStatus;
}
