import {Injectable, NotFoundException, BadRequestException} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { LabTest, LabTestDocument } from './schemas/lab-test.schema';
import { GlobalTest, GlobalTestDocument } from '@modules/laboratories/global-tests/schemas/global-test.schema';
import { CreateLabTestDto } from './dto/create-lab-test.dto';
import { UpdateLabTestDto } from './dto/update-lab-test.dto';



function buildNormalRange(param: any): string {
  if (param.isGenderSpecific) {
    const male =
      param.maleMin !== undefined && param.maleMax !== undefined
        ? `Male: ${param.maleMin}-${param.maleMax}`
        : '';
    const female =
      param.femaleMin !== undefined && param.femaleMax !== undefined
        ? `Female: ${param.femaleMin}-${param.femaleMax}`
        : '';
    if (male && female) return `${male}, ${female}`;
    if (male) return male;
    if (female) return female;
    return ''; // fallback if both missing
  } else {
    if (param.min !== undefined && param.max !== undefined) {
      return `${param.min}-${param.max}`;
    }
    if (param.min !== undefined) return `${param.min}-`;
    if (param.max !== undefined) return `-${param.max}`;
    return ''; // fallback if both missing
  }
}

//------------------ Duplicate Parameter Prevention------------
function normalizeParamName(name: string): string {
  return name.replace(/\b(total|serum|plasma|blood)\b/gi, "")
             .replace(/\s+/g, "")
             .toLowerCase();
}

function hasDuplicateParamNames(params: any[]): string | null {
  const names = (params || []).map(p => normalizeParamName(p.name ?? ''));
  const seen = new Set();
  for (const n of names) {
    if (seen.has(n)) return n;
    seen.add(n);
  }
  return null;
}



@Injectable()
export class LabTestService {
  constructor(
    @InjectModel(LabTest.name) private labTestModel: Model<LabTestDocument>,
    @InjectModel(GlobalTest.name) private globalTestModel: Model<GlobalTestDocument>,
  ) {}

  async copyGlobalTestsToLab(labId: string) {
    const globalTests = await this.globalTestModel.find();
    const labTests = globalTests.map((test) => ({
      labId: new Types.ObjectId(labId),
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
    return this.labTestModel.find({ labId: new Types.ObjectId(labId) });

  }

  //------------------Lab Departments--------------




  async getLabTestById(id: string, labId: string) {
    return this.labTestModel.findOne({
      _id: new Types.ObjectId(id),
      labId: new Types.ObjectId(labId),
    }).lean();

  }


  async getImportedGlobalTestIds(labId: string): Promise<string[]> {
    const importedTests = await this.labTestModel
      .find({ labId: new Types.ObjectId(labId), globalTestId: { $exists: true } })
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

    const existingTests = await this.labTestModel.find({ labId: new Types.ObjectId(labId) });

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
    if (Array.isArray(testData.parameters)) {
       const dupParam = hasDuplicateParamNames(testData.parameters);
         if (dupParam) {
              throw new BadRequestException(`Duplicate parameter name: "${dupParam}"`);
         }
    }

    return this.labTestModel.create({ ...testData, labId: new Types.ObjectId(labId) });

  }

  async updateLabTest(labId: string, testId: string, updateData: UpdateLabTestDto) {
    const existing = await this.labTestModel.findOne({
      _id: new Types.ObjectId(testId),
      labId: new Types.ObjectId(labId),
    });

    if (!existing) throw new NotFoundException("Test not found");

    if (updateData.isActive === true) {
      const priceToCheck = updateData.price ?? existing.price;
      const timeToCheck = updateData.timeRequired ?? existing.timeRequired;

      if (!Number.isFinite(priceToCheck) || !timeToCheck?.trim()) {
        throw new BadRequestException("Price and Time Required must be set before activating.");
      }
    }

    // ✅ Preserve & merge parameters
    if (Array.isArray(updateData.parameters)) {
      const existingParams = existing.parameters || [];
      const dupParam = hasDuplicateParamNames(updateData.parameters);
        if (dupParam) {
          throw new BadRequestException(`Duplicate parameter name: "${dupParam}"`);
        }

      updateData.parameters = updateData.parameters.map((newParam) => {
        const old = existingParams.find((p: any) =>
          p._id?.toString() === (newParam as any)._id?.toString() ||
          p.name === newParam.name
        );

        return {
          ...newParam,
          normalRange: newParam.normalRange?.trim()
            ? newParam.normalRange
            : old?.normalRange?.trim()
            ? old.normalRange
            : buildNormalRange(newParam),
        };
      });
    } else {
      delete updateData.parameters;
    }


    return this.labTestModel.findOneAndUpdate(
      { _id: new Types.ObjectId(testId),  labId: new Types.ObjectId(labId) },
      updateData,
      { new: true, omitUndefined: true }
    );
  }


  async deleteLabTest(labId: string, testId: string) {
    return this.labTestModel.findOneAndDelete(
        { _id: new Types.ObjectId(testId),
            labId: new Types.ObjectId(labId),
        }
    );
  }

  async importSingleGlobalTest(globalTestId: string, labId: string) {
    const existing = await this.labTestModel.findOne({
      labId: new Types.ObjectId(labId),
      globalTestId: new Types.ObjectId(globalTestId),
    });
    if (existing) throw new BadRequestException("This test has already been imported.");

    const globalTest = await this.globalTestModel.findById(globalTestId);
    if (!globalTest) throw new NotFoundException('Global Test not found');

    const newLabTest = new this.labTestModel({
      labId: new Types.ObjectId(labId),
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
      labId: new Types.ObjectId(labId),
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