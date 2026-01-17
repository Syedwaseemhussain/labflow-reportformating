import { Test, TestingModule } from '@nestjs/testing';
import { LabTemplatesController } from './lab-templates.controller';

describe('LabTemplatesController', () => {
  let controller: LabTemplatesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [LabTemplatesController],
    }).compile();

    controller = module.get<LabTemplatesController>(LabTemplatesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
