import { Test, TestingModule } from '@nestjs/testing';
import { PatientAccessController } from './patient-access.controller';

describe('PatientAccessController', () => {
  let controller: PatientAccessController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PatientAccessController],
    }).compile();

    controller = module.get<PatientAccessController>(PatientAccessController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
