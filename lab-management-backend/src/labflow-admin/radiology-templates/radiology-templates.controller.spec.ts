import { Test, TestingModule } from '@nestjs/testing';
import { RadiologyTemplatesController } from './radiology-templates.controller';

describe('RadiologyTemplatesController', () => {
  let controller: RadiologyTemplatesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RadiologyTemplatesController],
    }).compile();

    controller = module.get<RadiologyTemplatesController>(RadiologyTemplatesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
