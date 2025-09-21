// src/global-tests/global-tests.service.ts

import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { GlobalTest, GlobalTestDocument } from './schemas/global-test.schema';
import { CreateGlobalTestDto } from './dto/create-global-test.dto';
import { UpdateGlobalTestDto } from './dto/update-global-test.dto';
import { GetGlobalTestsDto } from './dto/get-global-tests.dto';


@Injectable()
export class GlobalTestsService {
  constructor(
    @InjectModel(GlobalTest.name)
    private globalTestModel: Model<GlobalTestDocument>,
  ) { }

  async findAll(queryDto: GetGlobalTestsDto) {
    const {
      search,
      testType,
      testCategory,
      isActive,
      page=1,
      limit=10,
      sortBy= "createdAt",
      sortOrder = "desc",
    } = queryDto;

    // Build filter
    const filter: any = {};

    if (search) {
      filter.$or = [
        { testName: { $regex: search, $options: 'i' } },
        { aliases: { $in: [new RegExp(search, 'i')] } },
        { shortNames: { $in: [new RegExp(search, 'i')] } }
      ];
    }

    if (testType) filter.testType = testType;
    if (testCategory) filter.testCategory = testCategory;
    if (typeof isActive === 'boolean') filter.isActive = isActive;


    // Calculate pagination
    const skip = (page - 1) * limit;
    const sort: Record<string, 1 | -1> = { [sortBy]: sortOrder === 'desc' ? -1 : 1 };

    // Execute query with pagination
    const [data, total] = await Promise.all([
      this.globalTestModel
        .find(filter)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      this.globalTestModel.countDocuments(filter)
    ]);

    return {
      data,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  async create(createDto: CreateGlobalTestDto) {
    return this.globalTestModel.create(createDto);
  }

  async update(id: string, updateDto: UpdateGlobalTestDto) {
    const updated = await this.globalTestModel.findByIdAndUpdate(id, updateDto, {
      new: true,
    });

    if (!updated) throw new NotFoundException('Test not found');
    return updated;
  }

  async delete(id: string) {
    const deleted = await this.globalTestModel.findByIdAndDelete(id);
    if (!deleted) throw new NotFoundException('Test not found');
    return { message: 'Test deleted successfully' };
  }
}
