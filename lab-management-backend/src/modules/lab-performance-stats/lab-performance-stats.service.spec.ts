import { Test, TestingModule } from '@nestjs/testing';
import { LabPerformanceStatsService } from './lab-performance-stats.service';

describe('LabPerformanceStatsService', () => {
  let service: LabPerformanceStatsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [LabPerformanceStatsService],
    }).compile();

    service = module.get<LabPerformanceStatsService>(LabPerformanceStatsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
