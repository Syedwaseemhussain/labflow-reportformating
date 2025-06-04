// src/global-tests/global-tests.service.ts

import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { GlobalTest, GlobalTestDocument } from './schemas/global-test.schema';
import { CreateGlobalTestDto } from './dto/create-global-test.dto';
import { UpdateGlobalTestDto } from './dto/update-global-test.dto';

@Injectable()
export class GlobalTestsService {
  constructor(
    @InjectModel(GlobalTest.name)
    private globalTestModel: Model<GlobalTestDocument>,
  ) {}

  async findAll() {
    const data = await this.globalTestModel.find();
    //console.log('Fetched Global Tests:', data);
    return data;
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
