import { Test, TestingModule } from '@nestjs/testing';
import { SampleCollectionService } from './sample-collection.service';

describe('SampleCollectionService', () => {
  let service: SampleCollectionService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [SampleCollectionService],
    }).compile();

    service = module.get<SampleCollectionService>(SampleCollectionService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
