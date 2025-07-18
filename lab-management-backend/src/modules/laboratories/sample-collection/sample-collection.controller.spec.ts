import { Test, TestingModule } from '@nestjs/testing';
import { SampleCollectionController } from './sample-collection.controller';

describe('SampleCollectionController', () => {
  let controller: SampleCollectionController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SampleCollectionController],
    }).compile();

    controller = module.get<SampleCollectionController>(SampleCollectionController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
