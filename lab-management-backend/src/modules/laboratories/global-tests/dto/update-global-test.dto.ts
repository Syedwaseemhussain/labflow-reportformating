import { PartialType } from '@nestjs/mapped-types';
import { CreateGlobalTestDto } from './create-global-test.dto';

export class UpdateGlobalTestDto extends PartialType(CreateGlobalTestDto) {}
