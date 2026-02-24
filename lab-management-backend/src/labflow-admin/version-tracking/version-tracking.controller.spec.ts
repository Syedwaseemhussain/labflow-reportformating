import { Test, TestingModule } from '@nestjs/testing';
import { VersionTrackingController } from './version-tracking.controller';

describe('VersionTrackingController', () => {
  let controller: VersionTrackingController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [VersionTrackingController],
    }).compile();

    controller = module.get<VersionTrackingController>(VersionTrackingController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
