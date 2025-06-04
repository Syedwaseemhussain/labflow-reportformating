import { IsString } from 'class-validator';

export class ImportGlobalTestDto {
  @IsString()
  globalTestId: string;
}
