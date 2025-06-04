import { Test, TestingModule } from '@nestjs/testing';
import { FinancialOverviewService } from './financial-overview.service';

describe('FinancialOverviewService', () => {
  let service: FinancialOverviewService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [FinancialOverviewService],
    }).compile();

    service = module.get<FinancialOverviewService>(FinancialOverviewService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
