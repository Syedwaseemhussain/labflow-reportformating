import { Test, TestingModule } from '@nestjs/testing';
import { LabActiveStockController } from './lab-active-stock.controller';

describe('LabActiveStockController', () => {
  let controller: LabActiveStockController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [LabActiveStockController],
    }).compile();

    controller = module.get<LabActiveStockController>(LabActiveStockController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
