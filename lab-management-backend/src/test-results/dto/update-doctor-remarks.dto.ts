import { IsString, IsOptional } from 'class-validator';

export class UpdateDoctorRemarksDto {
  @IsString()
  doctorRemarks: string;

  @IsOptional()
    @IsString()
        reportedBy?: string;
}
