import { Test, TestingModule } from '@nestjs/testing';
import { LabUsageController } from './lab-usage.controller';

describe('LabUsageController', () => {
  let controller: LabUsageController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [LabUsageController],
    }).compile();

    controller = module.get<LabUsageController>(LabUsageController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
