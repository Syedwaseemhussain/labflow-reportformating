import { Test, TestingModule } from '@nestjs/testing';
import { PatientAccessService } from './patient-access.service';

describe('PatientAccessService', () => {
  let service: PatientAccessService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PatientAccessService],
    }).compile();

    service = module.get<PatientAccessService>(PatientAccessService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
