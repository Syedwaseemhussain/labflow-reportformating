import { Test, TestingModule } from '@nestjs/testing';
import { PatientTestController } from './patient-test.controller';

describe('PatientTestController', () => {
  let controller: PatientTestController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PatientTestController],
    }).compile();

    controller = module.get<PatientTestController>(PatientTestController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
