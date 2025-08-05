import { Test, TestingModule } from '@nestjs/testing';
import { LabflowInventoryitemsController } from './labflow-inventoryitems.controller';

describe('LabflowInventoryitemsController', () => {
  let controller: LabflowInventoryitemsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [LabflowInventoryitemsController],
    }).compile();

    controller = module.get<LabflowInventoryitemsController>(LabflowInventoryitemsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
