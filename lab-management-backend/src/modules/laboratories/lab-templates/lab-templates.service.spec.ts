import { Test, TestingModule } from '@nestjs/testing';
import { LabTemplatesService } from './lab-templates.service';

describe('LabTemplatesService', () => {
  let service: LabTemplatesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [LabTemplatesService],
    }).compile();

    service = module.get<LabTemplatesService>(LabTemplatesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
