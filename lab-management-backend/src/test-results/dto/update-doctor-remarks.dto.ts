import { IsString, IsOptional, IsMongoId } from 'class-validator';

export class UpdateDoctorRemarksDto {
  @IsOptional()
  @IsString()
  doctorRemarks?: string;

  @IsOptional()
  @IsMongoId()
  reportedBy?: string;
}
