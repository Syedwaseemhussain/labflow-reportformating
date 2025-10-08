import { Test, TestingModule } from '@nestjs/testing';
import { LabPerformanceStatsController } from './lab-performance-stats.controller';

describe('LabPerformanceStatsController', () => {
  let controller: LabPerformanceStatsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [LabPerformanceStatsController],
    }).compile();

    controller = module.get<LabPerformanceStatsController>(LabPerformanceStatsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
