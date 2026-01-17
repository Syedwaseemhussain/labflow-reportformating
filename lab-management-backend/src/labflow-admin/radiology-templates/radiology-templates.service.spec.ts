import { Test, TestingModule } from '@nestjs/testing';
import { RadiologyTemplatesService } from './radiology-templates.service';

describe('RadiologyTemplatesService', () => {
  let service: RadiologyTemplatesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [RadiologyTemplatesService],
    }).compile();

    service = module.get<RadiologyTemplatesService>(RadiologyTemplatesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
