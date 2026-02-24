import { Test, TestingModule } from '@nestjs/testing';
import { VersionTrackingService } from './version-tracking.service';

describe('VersionTrackingService', () => {
  let service: VersionTrackingService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [VersionTrackingService],
    }).compile();

    service = module.get<VersionTrackingService>(VersionTrackingService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
