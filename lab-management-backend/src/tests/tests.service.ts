import { Injectable, BadRequestException,ForbiddenException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Test, TestDocument } from './schemas/test.schema';
import { CreateTestDto } from './dto/create-test.dto';
import { UpdateTestDto } from './dto/update-test.dto';
import { getCanonicalTestName } from '../utils/test-alias.util';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';

@Injectable()
export class TestsService {
  constructor(@InjectModel(Test.name) private testModel: Model<TestDocument>) {}

  async create(createTestDto: CreateTestDto, user: AuthenticatedUser): Promise<Test> {
    const canonicalName = getCanonicalTestName(createTestDto.name);

    const exists = await this.testModel.findOne({
      labId: user.labId, // ✅ use labId from token
      canonicalName,
    });

    if (exists) {
      throw new BadRequestException('A similar test already exists.');
    }

    return this.testModel.create({
      ...createTestDto,
      canonicalName,
      labId: user.labId, // ✅ inject lab from JWT
    });
  }

  async findAll(user: AuthenticatedUser): Promise<Test[]> {
    return this.testModel.find({ labId: user.labId }).exec(); // ✅ Scoped by lab
  }


  async findAllByLab(labId: string): Promise<Test[]> {
    return this.testModel.find({ labId }).sort({ createdAt: -1 }).exec();

  }

  async findOne(id: string, user: AuthenticatedUser): Promise<Test | null> {
    const test = await this.testModel.findById(id).exec();
    if (!test || test.labId !== user.labId) {
      throw new ForbiddenException('Access denied.');
    }
    return test;
  }


  async update(id: string, updateTestDto: UpdateTestDto, user: AuthenticatedUser): Promise<Test | null> {

    const test = await this.testModel.findById(id);

        if (!test || test.labId !== user.labId) {
          throw new ForbiddenException('Access denied.');
        }

    if (updateTestDto.name) {
      updateTestDto = {
        ...updateTestDto,
        canonicalName: getCanonicalTestName(updateTestDto.name),
      };
    }

    return this.testModel.findByIdAndUpdate(id, updateTestDto, {
      new: true,
    });
  }

  async remove(id: string, user: AuthenticatedUser): Promise<void> {

     const test = await this.testModel.findById(id);

         if (!test || test.labId !== user.labId) {
           throw new ForbiddenException('You are not allowed to delete this test.');
         }


    await this.testModel.findByIdAndDelete(id);
  }
}
