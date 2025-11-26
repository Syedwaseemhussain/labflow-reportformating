import { Test, TestingModule } from '@nestjs/testing';
import { LabsDataController } from './labs_data.controller';

describe('LabsDataController', () => {
  let controller: LabsDataController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [LabsDataController],
    }).compile();

    controller = module.get<LabsDataController>(LabsDataController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
