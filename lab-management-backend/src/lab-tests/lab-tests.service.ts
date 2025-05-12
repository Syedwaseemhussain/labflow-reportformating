// src/lab-tests/lab-test.service.ts

import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { LabTest, LabTestDocument } from './schemas/lab-test.schema';
import { GlobalTest, GlobalTestDocument } from '@/global-tests/schemas/global-test.schema'; // ✅ import global test schema
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { CreateLabTestDto } from './dto/create-lab-test.dto';
import { UpdateLabTestDto } from './dto/update-lab-test.dto';


@Injectable()
export class LabTestService {
  constructor(
    @InjectModel(LabTest.name) private labTestModel: Model<LabTestDocument>,
    @InjectModel(GlobalTest.name) private globalTestModel: Model<GlobalTestDocument>,
  ) {}

  async copyGlobalTestsToLab(labId: string) {
    const globalTests = await this.globalTestModel.find();
    const labTests = globalTests.map((test) => ({
      labId,
      testName: test.testName,
      testType: test.testType,
      testCategory: test.testCategory,
      parameters: test.parameters,
    }));

    await this.labTestModel.insertMany(labTests);
    return { message: `Copied ${labTests.length} tests to lab.` };
  }

  async getLabTests(labId: string) {
    return this.labTestModel.find({ labId });
  }

  async updateLabTest(labId: string, testId: string, updateData: UpdateLabTestDto) {
    if (updateData.isActive === true) {
      const existing = await this.labTestModel.findOne({
        _id: testId,
        labId: new Types.ObjectId(labId),
      });
      if (!existing) {
        throw new NotFoundException("Test not found");
      }

      const priceToCheck = updateData.price ?? existing.price;
      const timeToCheck = updateData.timeRequired ?? existing.timeRequired;

      if (!Number.isFinite(priceToCheck) || !timeToCheck?.trim()) {
        throw new BadRequestException("Price and Time Required must be set before activating.");
      }
    }

    return this.labTestModel.findOneAndUpdate(
      { _id: testId, labId: new Types.ObjectId(labId) },
      updateData,
      { new: true }
    );
  }



  async addCustomTest(labId: string, testData: CreateLabTestDto) {
      console.log("Saving Test:", testData);
    return this.labTestModel.create({ ...testData, labId });
  }

  async deleteLabTest(labId: string, testId: string) {
    return this.labTestModel.findOneAndDelete({ _id: testId, labId });
  }


  async importSingleGlobalTest(globalTestId: string, labId: string) {

     // 🔍 Check if already imported
      const existing = await this.labTestModel.findOne({
        labId,
        globalTestId: new Types.ObjectId(globalTestId),
      });

      if (existing) {
        throw new BadRequestException("This test has already been imported.");
      }

      // ✅ Get global test
    const globalTest = await this.globalTestModel.findById(globalTestId);
    if (!globalTest) {
      throw new NotFoundException('Global Test not found');
    }

    const newLabTest = new this.labTestModel({
      labId,
      testName: globalTest.testName,
      testType: globalTest.testType,
      testCategory: globalTest.testCategory,
      parameters: globalTest.parameters,
      globalTestId: globalTest._id,
      isActive: false,
    });

    await newLabTest.save();
    return { message: "Test imported successfully!" };
  }

   async getImportedGlobalTestIds(labId: string): Promise<string[]> {
      const importedTests = await this.labTestModel.find({ lab: labId }, 'globalTestId');
      return importedTests
        .map(test => test.globalTestId)
        .filter((id): id is string => typeof id === 'string');

   }

   async getLabTestById(id: string) {
     return this.labTestModel.findById(id).lean(); // ✅ lean() = plain JSON
   }



}
