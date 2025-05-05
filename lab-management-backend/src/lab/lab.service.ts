// lab.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Lab, LabDocument } from './schemas/labs.schema';
import { UpdateLabDto } from './dto/update-lab.dto';

@Injectable()
export class LabService {
  constructor(
    @InjectModel(Lab.name) private readonly labModel: Model<LabDocument>,
  ) {}

  async getProfile(labId: string): Promise<Lab> {
    const lab = await this.labModel.findById(labId).lean();
    if (!lab) throw new NotFoundException('Lab not found');
    return lab;
  }

  async updateProfile(labId: string, updateData: UpdateLabDto): Promise<Lab> {
    const lab = await this.labModel.findByIdAndUpdate(labId, updateData, {
      new: true,
      runValidators: true,
    }).lean();

    if (!lab) throw new NotFoundException('Lab not found');
    return lab;
  }
}
