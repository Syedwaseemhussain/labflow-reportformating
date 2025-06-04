import { Test, TestingModule } from '@nestjs/testing';
import { OwnerDashboardController } from './owner_dashboard.controller';

describe('OwnerDashboardController', () => {
  let controller: OwnerDashboardController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [OwnerDashboardController],
    }).compile();

    controller = module.get<OwnerDashboardController>(OwnerDashboardController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
