// 📁 lab-templates/dto/update-lab-template.dto.ts
import { IsString, IsOptional, IsEnum } from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';
import { CreateLabTemplateDto } from './create-lab-template.dto';

export class UpdateLabTemplateDto extends PartialType(CreateLabTemplateDto) {
    // Inherits all fields as optional from CreateLabTemplateDto
}