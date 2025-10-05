import { Test, TestingModule } from '@nestjs/testing';
import { LabflowBillingService } from './labflow-billing.service';

describe('LabflowBillingService', () => {
  let service: LabflowBillingService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [LabflowBillingService],
    }).compile();

    service = module.get<LabflowBillingService>(LabflowBillingService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
