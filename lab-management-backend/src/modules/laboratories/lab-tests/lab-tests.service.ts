import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { LabTest, LabTestDocument } from './schemas/lab-test.schema';
import { GlobalTest, GlobalTestDocument } from '@modules/laboratories/global-tests/schemas/global-test.schema';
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
      shortNames: test.shortNames || [],
      aliases: test.aliases || [],
      globalTestId: test._id,
      isActive: false,
    }));

    await this.labTestModel.insertMany(labTests);
    return { message: `Copied ${labTests.length} tests to lab.` };
  }

  async getLabTests(labId: string) {
    return this.labTestModel.find({ labId });
  }

  async getLabTestById(id: string, labId: string) {
    return this.labTestModel.findOne({ _id: id, labId }).lean();
  }


  async getImportedGlobalTestIds(labId: string): Promise<string[]> {
    const importedTests = await this.labTestModel
      .find({ labId, globalTestId: { $exists: true } })
      .select('globalTestId')
      .lean();

    return importedTests
      .map((t) => {
        const id = t.globalTestId as unknown as Types.ObjectId | string | undefined;

        if (typeof id === 'string') return id;
        if (id instanceof Types.ObjectId) return id.toString();

        return null;
      })
      .filter((id): id is string => typeof id === 'string');
  }

  async addCustomTest(labId: string, testData: CreateLabTestDto) {
    const normalizedTestName = testData.testName.trim().toLowerCase();
    const normalizedAliases = (testData.shortNames || []).map(n => n.trim().toLowerCase());

    const existingTests = await this.labTestModel.find({ labId });

    for (const test of existingTests) {
      const existingNames = [
        test.testName?.trim().toLowerCase(),
        ...(test.shortNames || []).map(n => n.trim().toLowerCase()),
        ...(test.aliases || []).map(n => n.trim().toLowerCase()),
      ];

      const isConflict = [normalizedTestName, ...normalizedAliases].some(name =>
        existingNames.some(existing =>
          name.includes(existing) || existing.includes(name)
        )
      );

      if (isConflict) {
        throw new BadRequestException("A test with this name or alias already exists in your lab.");
      }
    }

    return this.labTestModel.create({ ...testData, labId });
  }

  async updateLabTest(labId: string, testId: string, updateData: UpdateLabTestDto) {
    if (updateData.isActive === true) {
      const existing = await this.labTestModel.findOne({
        _id: testId,
        labId: new Types.ObjectId(labId),
      });
      if (!existing) throw new NotFoundException("Test not found");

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

  async deleteLabTest(labId: string, testId: string) {
    return this.labTestModel.findOneAndDelete({ _id: testId, labId });
  }

  async importSingleGlobalTest(globalTestId: string, labId: string) {
    const existing = await this.labTestModel.findOne({
      labId,
      globalTestId: new Types.ObjectId(globalTestId),
    });
    if (existing) throw new BadRequestException("This test has already been imported.");

    const globalTest = await this.globalTestModel.findById(globalTestId);
    if (!globalTest) throw new NotFoundException('Global Test not found');

    const newLabTest = new this.labTestModel({
      labId,
      testName: globalTest.testName,
      testType: globalTest.testType,
      testCategory: globalTest.testCategory,
      parameters: globalTest.parameters,
      shortNames: globalTest.shortNames || [],
      aliases: globalTest.aliases || [],
      globalTestId: globalTest._id,
      isActive: false,
    });

    await newLabTest.save();
    return { message: "Test imported successfully!" };
  }

  async suggestShortNames(search: string, labId: string) {
    const regex = new RegExp(search, 'i');
    const tests = await this.labTestModel.find({
      labId,
      $or: [ { testName: regex }, { shortNames: regex }, { aliases: regex } ],
    }).limit(10);


    const names = [
      ...tests.map(t => t.testName),
      ...tests.flatMap(t => t.shortNames || []),
      ...tests.flatMap(t => t.aliases || []),
    ];

    return Array.from(new Set(names.map(n => n.trim())));
  }
}
