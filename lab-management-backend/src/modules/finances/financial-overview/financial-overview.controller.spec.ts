import { Test, TestingModule } from '@nestjs/testing';
import { FinancialOverviewController } from './financial-overview.controller';

describe('FinancialOverviewController', () => {
  let controller: FinancialOverviewController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [FinancialOverviewController],
    }).compile();

    controller = module.get<FinancialOverviewController>(FinancialOverviewController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
