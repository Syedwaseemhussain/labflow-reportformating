import { Test, TestingModule } from '@nestjs/testing';
import { GlobalTestsController } from './global-tests.controller';

describe('GlobalTestsController', () => {
  let controller: GlobalTestsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [GlobalTestsController],
    }).compile();

    controller = module.get<GlobalTestsController>(GlobalTestsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
