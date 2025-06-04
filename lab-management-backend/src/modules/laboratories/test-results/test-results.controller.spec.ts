import { Test, TestingModule } from '@nestjs/testing';
import { TestResultsController } from './test-results.controller';

describe('TestResultsController', () => {
  let controller: TestResultsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TestResultsController],
    }).compile();

    controller = module.get<TestResultsController>(TestResultsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
