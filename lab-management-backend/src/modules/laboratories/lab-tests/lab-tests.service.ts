import { Injectable, NotFoundException, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { LabTest, LabTestDocument } from './schemas/lab-test.schema';
import { GlobalTest, GlobalTestDocument } from '@modules/laboratories/global-tests/schemas/global-test.schema';
import { CreateLabTestDto } from './dto/create-lab-test.dto';
import { UpdateLabTestDto } from './dto/update-lab-test.dto';
import { QueryLabTestDto } from './dto/query-lab-test.dto';
import { CreateHealthPackageDto } from './dto/create-health-package.dto';
import { HealthPackage, HealthPackageDocument } from './schemas/health-package.schema';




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
    @InjectModel(HealthPackage.name) private healthPackageModel: Model<HealthPackageDocument>,
  ) { }

  async getLabTestsWithPagination(labId: string, queryDto: QueryLabTestDto) {
    const {
      search,
      testType,
      testCategory,
      isActive,
      isArchived,
      page = 1,
      limit = 10,
      sortBy = "createdAt",
      sortOrder = "desc",
      testTypes,
      testCategories
    } = queryDto;

    // Build filter
    const filter: any = { labId: new Types.ObjectId(labId) };

    // Search filter
    if (search) {
      filter.$or = [
        { testName: { $regex: search, $options: 'i' } },
        { shortNames: { $in: [new RegExp(search, 'i')] } },
        { aliases: { $in: [new RegExp(search, 'i')] } }
      ];
    }

    // Additional filters
    if (testType) filter.testType = testType;
    if (testCategory) filter.testCategory = testCategory;
    if (typeof isActive === 'boolean') filter.isActive = isActive;
    if (isArchived !== undefined) {
      filter.archivedAt = isArchived ? { $ne: null } : null;
    }

    // Array filters
    if (testTypes && testTypes.length > 0) {
      filter.testType = { $in: testTypes };
    }
    if (testCategories && testCategories.length > 0) {
      filter.testCategory = { $in: testCategories };
    }

    // Calculate pagination
    const skip = (page - 1) * limit;
    const sort: Record<string, 1 | -1> = { [sortBy]: sortOrder === 'desc' ? -1 : 1 };

    // Execute query with pagination
    const [data, total] = await Promise.all([
      this.labTestModel
        .find(filter)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      this.labTestModel.countDocuments(filter)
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

  async getAllLabTests(labId: string) {
    return this.labTestModel.find({ labId: new Types.ObjectId(labId), isActive: true })
      .select("testName testCategory testType price timeRequired")
      .lean();
  }


  // Add this method to get distinct values for filters
  async getDistinctValues(labId: string, field: 'testType' | 'testCategory') {
    return this.labTestModel.distinct(field, {
      labId: new Types.ObjectId(labId),
      isActive: true
    });
  }

  // Add this method to get test statistics
  async getTestStatistics(labId: string) {
    const [totalTests, activeTests, archivedTests] = await Promise.all([
      this.labTestModel.countDocuments({ labId: new Types.ObjectId(labId) }),
      this.labTestModel.countDocuments({
        labId: new Types.ObjectId(labId),
        isActive: true,
        archivedAt: null
      }),
      this.labTestModel.countDocuments({
        labId: new Types.ObjectId(labId),
        archivedAt: { $ne: null }
      })
    ]);

    const distinctTypes = await this.labTestModel.distinct('testType', {
      labId: new Types.ObjectId(labId)
    });

    const distinctCategories = await this.labTestModel.distinct('testCategory', {
      labId: new Types.ObjectId(labId)
    });

    return {
      totalTests,
      activeTests,
      archivedTests,
      inactiveTests: totalTests - activeTests - archivedTests,
      distinctTypes: distinctTypes.length,
      distinctCategories: distinctCategories.length
    };
  }

  //------------------Lab Departments--------------

  //  -------------Ranges check----------------
  private classifyParameter(param: any, testName: string, testCategory: string) {
    const name = (param.name || "").toLowerCase();
    const range = (param.normalRange || "").toLowerCase().trim();
    const category = (testCategory || "").toLowerCase();

    // 🔹0. WBC/RBC/Pus Cell special dropdown
    if (
      category === "urinalysis" &&
      (name.includes("wbc") || name.includes("rbc") || name.includes("pus"))
    ) {

      return {
        inputType: "text",
        options: ["Nil", "Negative", "1-2", "2-4", "4-6", "6-10", "10-15", "Numerous"]
      };
    }

    // 🔹 1. Nil / Trace / Plus grading
    if (
      category === "urinalysis" &&
      (
        name.includes("protein") ||
        name.includes("glucose") ||
        name.includes("bile") ||
        name.includes("ketones") ||
        name.includes("bilirubin") ||
        name.includes("leukocyte") ||
        name.includes("nitrite") ||
        name.includes("blood") ||
        name.includes("amorphous") ||
        name.includes("phosphate") ||
        name.includes("calcium") ||
        name.includes("crystals") ||
        name.includes("uric acid")
      )
    ) {
      return {
        inputType: "dropdown",
        options: ["Nil", "Negative", "Trace", "+", "++", "+++", "++++", "Numerous"]
      };
    }

    // 🔹 1.1 Gravity Ranges
    if (
      category === "urinalysis" &&
      (
        name.includes("gravity") ||
        name.includes("specific gravity")
      )
    ) {
      return {
        inputType: "dropdown",
        options: ["1.005", "1.010", "1.015", "1.020", "1.025", "1.030"]
      };
    }

    //🔹 1.2 pH Ranges
    if (
      category === "urinalysis" &&
      /\bph\b/i.test(name)
    ) {
      return {
        inputType: "dropdown",
        options: ["5.0", "5.5", "6.0", "6.5", "7.0", "7.5", "8.0"]
      };
    }

    // 🔹1.3 Semen Analysis - Opinion Dropdown
    if (name.includes("opinion") && testName?.toLowerCase().includes("semen")) {
      return {
        inputType: "dropdown",
        options: [
          "Normal Semen",
          "Azoospermia",
          "Oligospermia",
          "Necrozoospermia",
          "Oligonecrozoospermia",
          "Asthenozoospermia",
          "Teratozoospermia",
          "Oligoasthenoteratozoospermia (OAT)",
        ]
      };
    }
    // 🔹1.3.1 Semen Analysis - Opinion Dropdown
    if (
      category === "andrology" &&
      (name.includes("sperm") || name.includes("count"))
    ) {

      return {
        inputType: "text",
      };
    }

    // 🔹1.3.2 Time tests
    if (
      param.valueType === "time" ||
      /bleeding\s*-?\s*time/.test(name) ||
      /clotting\s*-?\s*time/.test(name)
    ) {
      return { inputType: "time" };
    }

    // 🔹 2. Pure numeric range (e.g. "3.5 - 5.5" or "10-20")
    if (/^\s*\d+(\.\d+)?\s*-\s*\d+(\.\d+)?\s*$/.test(range)) {
      return { inputType: "number" };
    }

    // 🔹 3. Positive/Negative
    if (/\b(positive|negative|equivocal|borderline)\b/.test(range)) {
      return { inputType: "dropdown", options: ["Positive", "Negative", "Equivocal", "Borderline"] };
    }


    // 🔹 4. Reactive / Non-reactive
    if (/\b(reactive|non[-\s]?reactive)\b/.test(range)) {
      return { inputType: "dropdown", options: ["Reactive", "Non-Reactive"] };
    }


    // 🔹 5. Urine appearance / clarity
    if (/\b(clear|turbid|hazy|cloudy)\b/.test(range)) {
      return { inputType: "dropdown", options: ["Clear", "Hazy", "Turbid", "Cloudy"] };
    }

    // 🔹 6. Absent / Present / None seen
    if (/\b(absent|present|none seen|not seen)\b/.test(range)) {
      return { inputType: "dropdown", options: ["Absent", "Present", "Not Seen"] };
    }

    // 🔹 7. No growth / Sterile / Pathogen check
    if (/\b(no growth|sterile|no pathogenic)\b/.test(range)) {
      return { inputType: "dropdown", options: ["No Growth", "Growth Present"] };
    }

    // 🔹 8. Blood groups
    if (/\b(a\+|a-|b\+|b-|ab\+|ab-|o\+|o-)\b/.test(range)) {
      return { inputType: "dropdown", options: ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"] };
    }

    // 🔹 9.  Color dropdown
    if (name.includes('color')) {
      return {
        inputType: "dropdown",
        options: ["Yellow", "Pale Yellow", "Light Yellow", "Deep Yellow", "Dark Yellow", "Red", "Black", "Amber", "Brown", "Green"]
      };
    }

    // 🔹10.  Grading parameters (Few, Moderate, Many, None)
    if (range.includes('few') || range.includes('none') || name.includes('cells') ||
      name.includes('casts') || name.includes('crystals')) {
      return {
        inputType: "dropdown",
        options: ["None", "Nil", "Few", "Moderate", "Many"]
      };
    }

    // 🔹 11.  Blood Group dropdown
    if (name.includes('blood group')) {
      return {
        inputType: "dropdown",
        options: ["A", "B", "AB", "O"]
      };
    }



    // 🔹 Default fallback
    return { inputType: "text" };
  }


  async getLabTestById(id: string, labId: string) {
    const test = await this.labTestModel.findOne({
      _id: new Types.ObjectId(id),
      labId: new Types.ObjectId(labId),
    }).lean();

    if (!test) throw new NotFoundException("Test not found");

    // 🧠 Classify each parameter intelligently
    test.parameters = (test.parameters || []).map((param: any) => ({
      ...param,
      classification: this.classifyParameter(param, test.testName, test.testCategory),
    }));
    return test; // ✅ Final return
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
        existingNames.some(existing => name === existing)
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

    // --- Culture Validation ---
    if (testData.isCultureTest) {
      if (!testData.antibioticPanel || testData.antibioticPanel.length === 0) {
        throw new BadRequestException(
          "Antibiotic panel is required for culture tests."
        );
      }
    } else {
      testData.antibioticPanel = [];
      testData.specimenTypes = [];
    }

    return this.labTestModel.create({ ...testData, labId: new Types.ObjectId(labId) });

  }

  async updateLabTest(labId: string, testId: string, updateData: UpdateLabTestDto) {
    const existing = await this.labTestModel.findOne({
      _id: new Types.ObjectId(testId),
      labId: new Types.ObjectId(labId),
    });

    if (!existing) throw new NotFoundException("Test not found");

    // --- Culture Validation ---
    if (updateData.isCultureTest === true) {
      // Only validate if panel is explicitly provided
      if (updateData.antibioticPanel !== undefined && updateData.antibioticPanel.length === 0) {
        throw new BadRequestException("Antibiotic panel cannot be empty for culture tests.");
      }
    }

    if (updateData.isCultureTest === false) {
      updateData.antibioticPanel = [];
      updateData.specimenTypes = [];
    }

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
      { _id: new Types.ObjectId(testId), labId: new Types.ObjectId(labId) },
      updateData,
      { new: true, omitUndefined: true }
    );
  }


  async deleteLabTest(labId: string, testId: string) {
    return this.labTestModel.findOneAndDelete(
      {
        _id: new Types.ObjectId(testId),
        labId: new Types.ObjectId(labId),
      }
    );
  }

  //----------------Import Global Test--------------------------
  async importSingleGlobalTest(globalTestId: string, labId: string) {
    const existing = await this.labTestModel.findOne({
      labId: new Types.ObjectId(labId),
      globalTestId: new Types.ObjectId(globalTestId),
    });
    if (existing) throw new BadRequestException("This test has already been imported.");

    const globalTest = await this.globalTestModel.findById(globalTestId);
    if (!globalTest) throw new NotFoundException('Global Test not found');

    // ✅ Auto-detect and convert ranges for each parameter
    const processedParameters = globalTest.parameters.map(param => {
      const processedParam: any = { ...param };

      // Agar normalRange hai toh automatically parse karo
      if (param.normalRange) {
        const range = this.parseNormalRange(param.normalRange);
        Object.assign(processedParam, range);
      }

      // Agar unit qualitative hai toh valueType set karo
      if (param.unit && param.unit.toLowerCase() === 'qualitative' ||
        param.normalRange?.toLowerCase().includes('negative') ||
        param.normalRange?.toLowerCase().includes('positive')) {
        processedParam.valueType = 'qualitative';
      }

      return processedParam;
    });

    const newLabTest = new this.labTestModel({
      labId: new Types.ObjectId(labId),
      testName: globalTest.testName,
      testType: globalTest.testType,
      testCategory: globalTest.testCategory,
      parameters: processedParameters, // ✅ Processed parameters with ranges
      shortNames: globalTest.shortNames || [],
      aliases: globalTest.aliases || [],
      globalTestId: globalTest._id,
      isActive: false,
    });

    await newLabTest.save();
    return { message: "Test imported successfully!" };
  }

  async importBulkGlobalTests(
    globalTestIds: string[],
    labId: string
  ): Promise<{
    imported: string[];
    skipped: string[];
    failed: { globalTestId: string; reason: string }[];
  }> {

    const results = {
      imported: [] as string[],
      skipped: [] as string[],
      failed: [] as { globalTestId: string; reason: string }[],
    };

    const batchSize = 10;

    for (let i = 0; i < globalTestIds.length; i += batchSize) {
      const batch = globalTestIds.slice(i, i + batchSize);

      const batchResults = await Promise.all(
        batch.map(async (globalTestId) => {
          try {
            await this.importSingleGlobalTest(globalTestId, labId);
            return { status: 'imported' as const, id: globalTestId };
          } catch (err) {
            if (err instanceof BadRequestException) {
              return { status: 'skipped' as const, id: globalTestId };
            }
            return {
              status: 'failed' as const,
              id: globalTestId,
              reason: err?.message || 'Unknown error',
            };
          }
        })
      );

      for (const r of batchResults) {
        if (r.status === 'imported') {
          results.imported.push(r.id);
        } else if (r.status === 'skipped') {
          results.skipped.push(r.id);
        } else {
          results.failed.push({
            globalTestId: r.id,
            reason: r.reason!,
          });
        }
      }
    }

    return results;
  }
  //---------------------------------------------------------------


  // ✅ Helper function to parse normalRange string into structured data
  // In lab-tests.service.ts, enhance the parseNormalRange method
  private parseNormalRange(normalRange: string): any {
    const range = normalRange.toLowerCase();
    const result: any = {};

    // Check for qualitative patterns first
    const qualitativePatterns = [
      'negative', 'positive', 'reactive', 'non-reactive',
      'detected', 'not detected', 'absent', 'present',
      'equivocal', 'normal', 'abnormal'
    ];

    const isQualitative = qualitativePatterns.some(pattern =>
      range.includes(pattern)
    );

    if (isQualitative) {
      result.valueType = 'qualitative';
      return result;
    }

    // Then check for gender-specific ranges
    if (range.includes('male') && range.includes('female')) {
      result.isGenderSpecific = true;

      // Male range extraction
      const maleMatch = range.match(/male[:\s]*([\d.]+)\s*-\s*([\d.]+)/);
      if (maleMatch) {
        result.maleMin = maleMatch[1];
        result.maleMax = maleMatch[2];
      }

      // Female range extraction  
      const femaleMatch = range.match(/female[:\s]*([\d.]+)\s*-\s*([\d.]+)/);
      if (femaleMatch) {
        result.femaleMin = femaleMatch[1];
        result.femaleMax = femaleMatch[2];
      }

      result.valueType = 'number';
    }
    // Check for simple numeric ranges
    else {
      const simpleMatch = range.match(/([\d.]+)\s*-\s*([\d.]+)/);
      if (simpleMatch) {
        result.min = simpleMatch[1];
        result.max = simpleMatch[2];
        result.isGenderSpecific = false;
        result.valueType = 'number';
      }
    }

    return result;
  }

  async suggestShortNames(search: string, labId: string) {
    const regex = new RegExp(search, 'i');
    const tests = await this.labTestModel.find({
      labId: new Types.ObjectId(labId),
      $or: [{ testName: regex }, { shortNames: regex }, { aliases: regex }],
    }).limit(10);


    const names = [
      ...tests.map(t => t.testName),
      ...tests.flatMap(t => t.shortNames || []),
      ...tests.flatMap(t => t.aliases || []),
    ];

    return Array.from(new Set(names.map(n => n.trim())));
  }

  //------------------Get stats for Dashboard Test Types-------------------

  async getTestStatsByCategory(labId: string) {
    if (!Types.ObjectId.isValid(labId)) {
      throw new BadRequestException("Invalid labId");
    }

    const labObjectId = new Types.ObjectId(labId);
    // ✅ Single query - get all tests with only needed fields
    const tests = await this.labTestModel.find(
      { labId: labObjectId },
      { testCategory: 1, isActive: 1 } // Only fetch required fields
    ).lean();

    // ✅ Manual aggregation
    const statsMap = new Map();
    let totalAll = 0;

    tests.forEach(test => {
      const category = test.testCategory || "Uncategorized";

      if (!statsMap.has(category)) {
        statsMap.set(category, {
          category,
          total: 0,
          active: 0,
          inactive: 0
        });
      }
      const categoryStats = statsMap.get(category);
      categoryStats.total++;
      totalAll++;

      if (test.isActive === true) {
        categoryStats.active++;
      } else {
        categoryStats.inactive++;
      }
    });

    // ✅ Convert and calculate percentages
    return Array.from(statsMap.values())
      .map(item => ({
        ...item,
        percentage: totalAll > 0 ? Math.round((item.total / totalAll) * 100) : 0
      }))
      .sort((a, b) => b.total - a.total);
  }


  //-------------------- Health Packages-----------------------------------

  async createHealthPackage(
    createDto: CreateHealthPackageDto,
    labId: string,
    userId: string,
  ): Promise<HealthPackageDocument> {
    //console.log('Service reached!');
    // ✅ Convert IDs early
    const labObjectId = new Types.ObjectId(labId);
    const userObjectId = new Types.ObjectId(userId);

    // 1️⃣ Validate & convert test IDs
    const testObjectIds = createDto.testIds.map(id => {
      if (!Types.ObjectId.isValid(id)) {
        throw new BadRequestException(`Invalid test ID: ${id}`);
      }
      return new Types.ObjectId(id);
    });

    // ✅ Check if test array is empty
    if (testObjectIds.length === 0) {
      throw new BadRequestException('At least one test is required');
    }

    // 2️⃣ Fetch tests
    const tests = await this.labTestModel.find({
      _id: { $in: testObjectIds },
      labId: labObjectId,
      isActive: true,
    })
      .select('price testName testCategory _id')
      .lean();

    if (tests.length !== testObjectIds.length) {
      const foundIds = tests.map(t => t._id.toString());
      const missingIds = createDto.testIds.filter(id => !foundIds.includes(id));

      throw new BadRequestException(
        `Some tests not found or inactive: ${missingIds.join(', ')}`,
      );
    }

    // ✅ Validate package name uniqueness (Optional but recommended)
    const existingPackage = await this.healthPackageModel.findOne({
      name: createDto.name.trim(),
      labId: labObjectId,
    });

    if (existingPackage) {
      throw new BadRequestException(
        `A package with name "${createDto.name}" already exists`,
      );
    }

    // 3️⃣ Calculate prices
    const totalPrice = tests.reduce((sum, t) => sum + (t.price || 0), 0);

    this.validateDiscount(
      createDto.discountType,
      createDto.discountValue,
      totalPrice,
    );

    let finalPrice =
      createDto.discountType === 'percent'
        ? totalPrice - (totalPrice * createDto.discountValue) / 100
        : totalPrice - createDto.discountValue;

    finalPrice = Math.max(finalPrice, 0);

    // 4️⃣ Calculate savings
    const savingsAmount = totalPrice - finalPrice;
    const savingsPercentage =
      totalPrice > 0 ? Math.round((savingsAmount / totalPrice) * 100) : 0;

    // 5️⃣ Create and save
    const healthPackage = await this.healthPackageModel.create({
      name: createDto.name.trim(),
      description: createDto.description?.trim(),
      testIds: testObjectIds,
      discountType: createDto.discountType,
      discountValue: createDto.discountValue,
      totalPrice,
      finalPrice,
      isActive: createDto.isActive ?? true,
      labId: labObjectId,
      createdBy: userObjectId,
    });

    //console.log('Database insert successful:', healthPackage._id);

    return healthPackage;

    // // ✅ Optional: Populate test details before returning
    // const populated = await this.healthPackageModel
    //   .findById(healthPackage._id)
    //   .populate('testIds', 'testName price testCategory')
    //   .lean();

    // console.log('populated:', populated);

    // if (!populated) {
    //   throw new InternalServerErrorException('Health package not found after creation');
    // }

    // return populated;

  }

  // Helper method for discount validation
  private validateDiscount(
    discountType: 'percent' | 'flat',
    discountValue: number,
    totalPrice: number,
  ): void {
    if (discountType === 'percent') {
      if (discountValue > 100) {
        throw new BadRequestException('Discount percentage cannot exceed 100%');
      }
      if (discountValue < 0) {
        throw new BadRequestException('Discount percentage cannot be negative');
      }
    } else {
      if (discountValue > totalPrice) {
        throw new BadRequestException(
          `Flat discount (₹${discountValue}) cannot exceed total price (₹${totalPrice})`
        );
      }
      if (discountValue < 0) {
        throw new BadRequestException('Flat discount cannot be negative');
      }
    }
  }

  //----Update healthpack
  async updateHealthPackage(
    id: string,
    updateDto: CreateHealthPackageDto,
    labId: string,
    userId: string,
  ) {
    const labObjectId = new Types.ObjectId(labId);

    const pkg = await this.healthPackageModel.findOne({
      _id: new Types.ObjectId(id),
      labId: labObjectId,
    });

    if (!pkg) {
      throw new NotFoundException('Health package not found');
    }

    // 1️⃣ Validate test IDs
    const testObjectIds = updateDto.testIds.map(id => {
      if (!Types.ObjectId.isValid(id)) {
        throw new BadRequestException(`Invalid test ID: ${id}`);
      }
      return new Types.ObjectId(id);
    });

    if (testObjectIds.length === 0) {
      throw new BadRequestException('At least one test is required');
    }

    // 2️⃣ Fetch tests
    const tests = await this.labTestModel.find({
      _id: { $in: testObjectIds },
      labId: labObjectId,
      isActive: true,
    }).lean();

    if (tests.length !== testObjectIds.length) {
      throw new BadRequestException(
        'Some tests not found or inactive',
      );
    }

    // 3️⃣ Recalculate prices
    const totalPrice = tests.reduce((s, t) => s + (t.price || 0), 0);

    this.validateDiscount(
      updateDto.discountType,
      updateDto.discountValue,
      totalPrice,
    );

    const finalPrice =
      updateDto.discountType === 'percent'
        ? totalPrice - (totalPrice * updateDto.discountValue) / 100
        : totalPrice - updateDto.discountValue;

    const safeFinalPrice = Math.max(finalPrice, 0);

    // //const savingsAmount = totalPrice - safeFinalPrice;
    // const savingsPercentage =
    //   totalPrice > 0
    //     ? Math.round((savingsAmount / totalPrice) * 100)
    //     : 0;

    // 4️⃣ Update document
    pkg.name = updateDto.name.trim();
    pkg.description = updateDto.description?.trim();
    pkg.testIds = testObjectIds;
    pkg.discountType = updateDto.discountType;
    pkg.discountValue = updateDto.discountValue;
    pkg.totalPrice = totalPrice;
    pkg.finalPrice = safeFinalPrice;
    pkg.isActive = updateDto.isActive ?? true;

    await pkg.save();
    return pkg;
  }



  // get healttpack

  async getHealthPackages(labId: string) {
    return this.healthPackageModel
      .find({
        labId: new Types.ObjectId(labId), // ✅ FIX
        //isActive: true,
      })
      .populate('testIds', 'testName price testCategory')
      .sort({ createdAt: -1 })
      .lean();
  }

  //--- Toggle Health Package Status----
  async HealthPackageStatus(id: string, isActive: boolean, labId: string,) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid health package id');
    }

    const pkg = await this.healthPackageModel.findOneAndUpdate(
      {
        _id: new Types.ObjectId(id),
        labId: new Types.ObjectId(labId), // 🔐 tenant enforcement
      },
      { isActive },
      { new: true }
    );

    if (!pkg) {
      throw new NotFoundException('Health package not found');
    }

    return pkg;
  }

  //--- Delete Health Package
  async deletePackage(id: string, labId: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid health package id');
    }

    const pkg = await this.healthPackageModel.findOneAndUpdate(
      {
        _id: new Types.ObjectId(id),
        labId: new Types.ObjectId(labId), // 🔐 tenant enforcement
      },
      { isDeleted: true },
      { new: true }
    );

    if (!pkg) {
      throw new NotFoundException('Health package not found');
    }

    return { success: true };
  }


}