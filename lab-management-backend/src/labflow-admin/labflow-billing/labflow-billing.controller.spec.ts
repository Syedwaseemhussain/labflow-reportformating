import { Test, TestingModule } from '@nestjs/testing';
import { LabflowBillingController } from './labflow-billing.controller';

describe('LabflowBillingController', () => {
  let controller: LabflowBillingController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [LabflowBillingController],
    }).compile();

    controller = module.get<LabflowBillingController>(LabflowBillingController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
