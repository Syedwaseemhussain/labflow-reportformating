import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { BankCard } from './schemas/bank-card.schema';
import { CreateBankCardDto } from './dto/create-bank-card.dto';

@Injectable()
export class BankCardService {
  constructor(
    @InjectModel(BankCard.name) private model: Model<BankCard>
  ) {}

  async findByLab(labId: string) {
    return this.model.find({ labId: new Types.ObjectId(labId) });
  }

  async create(labId: string, dto: CreateBankCardDto) {
    const newCard = new this.model({
      ...dto,
      labId: new Types.ObjectId(labId),
      isActive: dto.isActive ?? true, // ✅ fallback

    });
    return newCard.save();
  }

  async toggleActive(labId: string, id: string) {
    const card = await this.model.findOne({ _id: new Types.ObjectId(id), labId: new Types.ObjectId(labId) });
    if (!card) throw new NotFoundException("Card not found");
    card.isActive = !card.isActive;
    return card.save();
  }

  async update(id: string, labId: string, dto: Partial<CreateBankCardDto>) {
    const card = await this.model.findOne({ _id: new Types.ObjectId(id), labId: new Types.ObjectId(labId) });
    if (!card) throw new NotFoundException("Bank card not found");

    if (dto.bankName !== undefined) card.bankName = dto.bankName;
    if (dto.discountPercentage !== undefined) card.discountPercentage = dto.discountPercentage;
    if (dto.startDate !== undefined) card.startDate = new Date(dto.startDate);
    if (dto.endDate !== undefined) card.endDate = new Date(dto.endDate);


    return card.save();
  }


}
