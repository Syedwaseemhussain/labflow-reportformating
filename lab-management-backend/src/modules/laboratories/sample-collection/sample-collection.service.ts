import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { SampleCollection, SampleCollectionDocument } from './schemas/sample-collection.schema';
import { InventoryItem, InventoryItemDocument } from '@modules/inventory/schemas/inventory-item.schema';
import { PatientTest, PatientTestDocument } from '@modules/laboratories/patient-tests/schemas/patient-test.schema'; // Adjust path
import { CreateSampleCollectionDto } from './dto/create-sample-collection.dto';

@Injectable()
export class SampleCollectionService {
  constructor(
    @InjectModel(SampleCollection.name) private sampleCollectionModel: Model<SampleCollectionDocument>,
    @InjectModel(InventoryItem.name) private inventoryItemModel: Model<InventoryItemDocument>,
    @InjectModel(PatientTest.name) private patientTestModel: Model<PatientTestDocument>,
  ) {}

  async getPendingSamplePatients(labId: string) {
    return this.patientTestModel.find({
      lab: labId,
      status: "pending",
    })
      .populate("patient", "fullName gender dateOfBirth contactNumber patientId")
      .populate("test", "testName testType testCategory")
      .sort({ createdAt: -1 })
      .lean()
      .then(list =>
        list
          .filter(pt => {
            const test = pt.test as any;
            return test?.testType?.toLowerCase() === "pathology";  // Ignore Radiology!
          })
          .map(pt => {
            const patient = pt.patient as any;
            const test = pt.test as any;
            return {
              id: pt._id,
              patientId: patient?.patientId ?? "",
              name: patient?.fullName ?? "",
              dateOfBirth: patient?.dateOfBirth ?? null,
              gender: patient?.gender ?? "",
              contact: patient?.contactNumber ?? "",
              testOrdered: test?.testName ?? "",
              orderDate: (pt as any).createdAt ?? null,
              status: pt.status
            }
          })
      );
  }

  async createSampleCollection(labId: string, dto: CreateSampleCollectionDto) {
    // Create new sample collection record
    const newCollection = new this.sampleCollectionModel({
      ...dto,
      labId: new Types.ObjectId(labId),
      collectionDate: new Date(dto.collectionDate),
    });

    await newCollection.save();

    // Inventory deduction code (commented out for now)
    /*
    for (const item of dto.itemsUsed) {
      const inv = await this.inventoryItemModel.findOne({
        _id: new Types.ObjectId(item.inventoryId),
        labId: new Types.ObjectId(labId),
      });

      if (!inv) {
        throw new BadRequestException(`Inventory item ${item.name} not found.`);
      }

      if (inv.quantity < item.quantityUsed) {
        throw new BadRequestException(`Insufficient stock for ${item.name}.`);
      }

      inv.quantity -= item.quantityUsed;
      await inv.save();
    }
    */
    // 3. Update PatientTest status
    await this.patientTestModel.findByIdAndUpdate(dto.patientTestId, { status: "collected" });

    return newCollection;
  }

  async getSampleCollections(labId: string) {
    return this.sampleCollectionModel.find({ labId: new Types.ObjectId(labId) }).lean();
  }
}
