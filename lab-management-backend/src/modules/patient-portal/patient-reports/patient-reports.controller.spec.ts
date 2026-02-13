import { Test, TestingModule } from '@nestjs/testing';
import { PatientReportsController } from './patient-reports.controller';

describe('PatientReportsController', () => {
  let controller: PatientReportsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PatientReportsController],
    }).compile();

    controller = module.get<PatientReportsController>(PatientReportsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
