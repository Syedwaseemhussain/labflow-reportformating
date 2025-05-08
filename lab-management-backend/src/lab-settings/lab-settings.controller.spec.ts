import { Test, TestingModule } from '@nestjs/testing';
import { LabSettingsController } from './lab-settings.controller';

describe('LabSettingsController', () => {
  let controller: LabSettingsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [LabSettingsController],
    }).compile();

    controller = module.get<LabSettingsController>(LabSettingsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
