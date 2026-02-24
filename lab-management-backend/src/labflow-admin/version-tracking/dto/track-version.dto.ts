
import { IsString, IsOptional, IsObject, MaxLength } from 'class-validator';

export class TrackVersionDto {

  @IsString()
  @MaxLength(50)
  version: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}