import { Test, TestingModule } from '@nestjs/testing';
import { PatientTestService } from './patient-test.service';

describe('PatientTestService', () => {
  let service: PatientTestService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PatientTestService],
    }).compile();

    service = module.get<PatientTestService>(PatientTestService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
