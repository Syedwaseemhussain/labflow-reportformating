import { IsNotEmpty, IsString, IsMongoId } from 'class-validator';

export class CancelTestDto {


  @IsNotEmpty()
  @IsString()
  reason: string;
}
