import { Test, TestingModule } from '@nestjs/testing';
import { LabstaffDoctorController } from './labstaff_doctor.controller';

describe('LabstaffDoctorController', () => {
  let controller: LabstaffDoctorController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [LabstaffDoctorController],
    }).compile();

    controller = module.get<LabstaffDoctorController>(LabstaffDoctorController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
