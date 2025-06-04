import { Test, TestingModule } from '@nestjs/testing';
import { GlobalTestsService } from './global-tests.service';

describe('GlobalTestsService', () => {
  let service: GlobalTestsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [GlobalTestsService],
    }).compile();

    service = module.get<GlobalTestsService>(GlobalTestsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
