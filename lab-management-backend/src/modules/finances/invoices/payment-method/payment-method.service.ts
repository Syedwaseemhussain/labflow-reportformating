import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { PaymentMethod } from './schemas/payment-method.schema';
import { CreatePaymentMethodDto } from './dto/create-payment-method.dto';

@Injectable()
export class PaymentMethodService {
  constructor(
    @InjectModel(PaymentMethod.name) private model: Model<PaymentMethod>
  ) {}

  async findByLab(labId: string) {
    return this.model.find({ labId });
  }

  async create(labId: string, dto: CreatePaymentMethodDto) {
    return this.model.create({ ...dto, labId });
  }

  async toggleActive(labId: string, id: string) {
    const method = await this.model.findOne({ _id: id, labId });
    if (!method) throw new NotFoundException("Payment method not found");

    method.isActive = !method.isActive;
    return method.save();
  }

}
