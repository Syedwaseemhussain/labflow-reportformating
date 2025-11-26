import { Test, TestingModule } from '@nestjs/testing';
import { LabsDataService } from './labs_data.service';

describe('LabsDataService', () => {
  let service: LabsDataService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [LabsDataService],
    }).compile();

    service = module.get<LabsDataService>(LabsDataService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
