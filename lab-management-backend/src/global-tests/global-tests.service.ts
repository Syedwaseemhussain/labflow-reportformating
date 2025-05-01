// src/modules/global-tests/global-tests.service.ts
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { GlobalTest, GlobalTestDocument } from './schemas/global-test.schema';
import { NotFoundException, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';


@Injectable()
@UseGuards(JwtAuthGuard)
export class GlobalTestsService {
  constructor(
    @InjectModel(GlobalTest.name) private globalTestModel: Model<GlobalTestDocument>
  ) {}

   async findAll() {
     const data = await this.globalTestModel.find();
     console.log("Fetched Global Tests:", data); // 👈 Add this line
     return data;
   }

  async create(data: any) {
    return this.globalTestModel.create(data);
  }

  async update(id: string, data: any) {
    return this.globalTestModel.findByIdAndUpdate(id, data, { new: true });
  }

  async delete(id: string) {
    return this.globalTestModel.findByIdAndDelete(id);
  }
}
