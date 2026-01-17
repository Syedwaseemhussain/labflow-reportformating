import { PartialType } from '@nestjs/mapped-types';
import { CreateRadiologyTemplateDto } from './create-radiology-template.dto';

export class UpdateRadiologyTemplateDto  extends PartialType(CreateRadiologyTemplateDto) {}
