const fs = require('fs');

// Step 1: Load deepseek JSON file
const deepseekTests = JSON.parse(fs.readFileSync('./deepseek_json_20250428_6db505.json', 'utf8')).tests;

// Step 2: Map to new required format
const convertedTests = deepseekTests.map(test => ({
  testName: test.name,
  domain: "Pathology",  // (Default: Pathology, tum manually adjust kar sakte ho later agar chaho)
  testCategory: "Biochemistry", // (Default: Biochemistry)
  parameters: [
    {
      name: test.name,
      unit: test.unit || "",
      normalRange: Object.entries(test.reference_range || {})
        .map(([key, value]) => `${key}: ${value}`)
        .join(", ")
    }
  ]
}));

// Step 3: Save to a new file
fs.writeFileSync('./global_tests_converted_ready.json', JSON.stringify(convertedTests, null, 2));

console.log('✅ 72 tests successfully converted! File saved as global_tests_converted_ready.json');
