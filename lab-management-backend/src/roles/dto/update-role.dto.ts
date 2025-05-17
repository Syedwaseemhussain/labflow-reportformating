// src/roles/dto/update-role.dto.ts


import { IsString, IsOptional, MinLength, ArrayNotEmpty, IsArray } from 'class-validator';

export class UpdateRoleDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  permissions?: string[];
}
