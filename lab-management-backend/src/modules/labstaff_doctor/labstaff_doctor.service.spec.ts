import { Test, TestingModule } from '@nestjs/testing';
import { LabstaffDoctorService } from './labstaff_doctor.service';

describe('LabstaffDoctorService', () => {
  let service: LabstaffDoctorService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [LabstaffDoctorService],
    }).compile();

    service = module.get<LabstaffDoctorService>(LabstaffDoctorService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
