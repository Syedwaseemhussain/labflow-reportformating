import { IsString, IsOptional, IsIn } from 'class-validator';

export class CreateLabflowInventoryItemDto {
  @IsString()
  name: string;

  @IsString()
  @IsIn(['Reagent', 'Kit']) // Only allow these two for built-in
  type: string;

  @IsString()
  category: string;

  @IsString()
  unit: string;

  @IsString()
  purchasedAs: string;



  @IsOptional()
  @IsString()
  color?: string;

  @IsOptional()
  isBuiltin?: boolean;
}
