// 📁 lab-templates/dto/create-lab-template.dto.ts
import { IsString, IsOptional, IsEnum, IsNotEmpty, IsArray } from 'class-validator';

export class CreateLabTemplateDto {
    @IsString()
    @IsNotEmpty({ message: 'Template name is required' })
    name: string;

    @IsString()
    @IsNotEmpty({ message: 'Modality is required' })
    modality: string;

    @IsString()
    @IsOptional()
    contentHtml?: string;

    @IsArray()
    @IsOptional()
    @IsString({ each: true })
    suggestedTestNames?: string[];

    @IsEnum(['ACTIVE', 'DRAFT', 'INACTIVE'])
    @IsOptional()
    status?: 'ACTIVE' | 'DRAFT' | 'INACTIVE';
}