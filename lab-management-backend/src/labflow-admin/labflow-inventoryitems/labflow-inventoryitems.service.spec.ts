import { Test, TestingModule } from '@nestjs/testing';
import { LabflowInventoryitemsService } from './labflow-inventoryitems.service';

describe('LabflowInventoryitemsService', () => {
  let service: LabflowInventoryitemsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [LabflowInventoryitemsService],
    }).compile();

    service = module.get<LabflowInventoryitemsService>(LabflowInventoryitemsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
