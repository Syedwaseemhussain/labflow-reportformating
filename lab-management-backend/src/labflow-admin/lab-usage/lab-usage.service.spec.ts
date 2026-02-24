import { Test, TestingModule } from '@nestjs/testing';
import { LabUsageService } from './lab-usage.service';

describe('LabUsageService', () => {
  let service: LabUsageService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [LabUsageService],
    }).compile();

    service = module.get<LabUsageService>(LabUsageService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
