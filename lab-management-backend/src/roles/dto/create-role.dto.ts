// src/roles/dto/create-role.dto.ts
import { IsString, MinLength, ArrayNotEmpty, IsArray, IsNotEmpty, IsOptional, IsMongoId } from 'class-validator';

export class CreateRoleDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  permissions: string[];

   @IsOptional()
    @IsMongoId()
    lab?: string; // ✅ Optional labId to scope to specific lab

    @IsOptional()
    isSystem?: boolean; // ✅ Optional flag (used only for initial seeding)
}
