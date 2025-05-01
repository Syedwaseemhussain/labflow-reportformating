// ✅ seed-global-tests.js
const mongoose = require('mongoose');
const fs = require('fs');

const MONGO_URI = 'mongodb://localhost:27017/labflow';

mongoose.connect(MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('✅ Connected to MongoDB'))
.catch((err) => {
  console.error('❌ MongoDB Connection Error:', err);
  process.exit(1);
});

const globalTestSchema = new mongoose.Schema({}, { strict: false });
const GlobalTest = mongoose.model('GlobalTest', globalTestSchema, 'global_tests');

const globalTests = JSON.parse(fs.readFileSync('./global_tests_converted_ready.json', 'utf8'));

async function seedGlobalTests() {
  try {
    await GlobalTest.deleteMany({});
    await GlobalTest.insertMany(globalTests);
    console.log(`✅ Successfully seeded ${globalTests.length} global tests`);
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding Error:', error);
    process.exit(1);
  }
}

seedGlobalTests();
