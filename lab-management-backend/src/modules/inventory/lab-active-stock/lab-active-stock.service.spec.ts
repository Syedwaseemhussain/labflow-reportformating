import { Test, TestingModule } from '@nestjs/testing';
import { LabActiveStockService } from './lab-active-stock.service';

describe('LabActiveStockService', () => {
  let service: LabActiveStockService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [LabActiveStockService],
    }).compile();

    service = module.get<LabActiveStockService>(LabActiveStockService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
