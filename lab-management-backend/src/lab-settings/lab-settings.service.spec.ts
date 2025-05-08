import { Test, TestingModule } from '@nestjs/testing';
import { LabSettingsService } from './lab-settings.service';

describe('LabSettingsService', () => {
  let service: LabSettingsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [LabSettingsService],
    }).compile();

    service = module.get<LabSettingsService>(LabSettingsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
