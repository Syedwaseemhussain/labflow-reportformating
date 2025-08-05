import { PartialType } from '@nestjs/mapped-types';
import { CreateLabflowInventoryItemDto } from './create-labflow-inventoryitems.dto';

export class UpdateLabflowInventoryItemDto extends PartialType(CreateLabflowInventoryItemDto) {}
