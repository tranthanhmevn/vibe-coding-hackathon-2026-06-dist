const http = require('http');

const API_URL = 'http://localhost:4000';

function getMeetings(search) {
  return new Promise((resolve, reject) => {
    let url = `${API_URL}/api/meetings`;
    if (search) {
      url += `?search=${encodeURIComponent(search)}`;
    }
    http.get(url, (res) => {
      if (res.statusCode !== 200) {
        reject(new Error(`Failed with status: ${res.statusCode}`));
        return;
      }
      let rawData = '';
      res.on('data', (chunk) => { rawData += chunk; });
      res.on('end', () => {
        try {
          resolve(JSON.parse(rawData));
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

async function runTests() {
  console.log("==================================================");
  console.log("Running Search API Integration Tests...");
  console.log("API URL:", API_URL);
  
  try {
    // Test Case 1: Fetch all meetings (without query parameter)
    console.log("\n[Test 1] Fetch all meetings...");
    const allMeetings = await getMeetings();
    console.log(`- Retrieved ${allMeetings.length} meetings.`);
    if (allMeetings.length === 0) {
      throw new Error("No meetings found. Please make sure the database is seeded.");
    }
    console.log("✅ [Test 1] Passed!");

    // Test Case 2: Search for a term that only exists in a single meeting's body ("Datadog")
    console.log("\n[Test 2] Search for 'Datadog' (only in one note's body)...");
    const datadogResults = await getMeetings('Datadog');
    console.log(`- Retrieved ${datadogResults.length} matches.`);
    if (datadogResults.length !== 1) {
      throw new Error(`Expected exactly 1 result, got ${datadogResults.length}`);
    }
    const match = datadogResults[0];
    console.log(`- Title: "${match.title}"`);
    if (!match.body.includes('Datadog')) {
      throw new Error(`The matching note's body does not contain 'Datadog'!`);
    }
    console.log("✅ [Test 2] Passed!");

    // Test Case 3: Search for a term that doesn't exist ("xyz123abc")
    console.log("\n[Test 3] Search for non-existent term 'xyz123abc'...");
    const noResults = await getMeetings('xyz123abc');
    console.log(`- Retrieved ${noResults.length} matches.`);
    if (noResults.length !== 0) {
      throw new Error(`Expected 0 results, got ${noResults.length}`);
    }
    console.log("✅ [Test 3] Passed!");

    // Test Case 4: Verify case-insensitive behavior and sorting order ("sprint")
    console.log("\n[Test 4] Search for 'sprint' (case-insensitive, multiple matches) & check sorting order...");
    const sprintResults = await getMeetings('sprint');
    console.log(`- Retrieved ${sprintResults.length} matches.`);
    if (sprintResults.length < 2) {
      throw new Error(`Expected multiple sprint results, got ${sprintResults.length}`);
    }
    
    // Check descending sorting order
    for (let i = 0; i < sprintResults.length - 1; i++) {
      const current = new Date(sprintResults[i].meetingDate).getTime();
      const next = new Date(sprintResults[i+1].meetingDate).getTime();
      if (current < next) {
        throw new Error(`Results are not sorted by meetingDate descending! Index ${i} date: ${sprintResults[i].meetingDate}, Index ${i+1} date: ${sprintResults[i+1].meetingDate}`);
      }
    }
    console.log("- All returned matches are correctly sorted in descending order of meetingDate.");
    console.log("✅ [Test 4] Passed!");

    console.log("\n🎉 ALL TESTS PASSED SUCCESSFULLY!");
    process.exit(0);
  } catch (error) {
    console.error("\n❌ TEST FAILED:", error.message);
    process.exit(1);
  }
}

runTests();
