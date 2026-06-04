const http = require('http');

const API_URL = 'http://localhost:4000';

function getMeetings(search, tag) {
  return new Promise((resolve, reject) => {
    const params = [];
    if (search) params.push(`search=${encodeURIComponent(search)}`);
    if (tag) params.push(`tag=${encodeURIComponent(tag)}`);
    const queryString = params.length > 0 ? `?${params.join('&')}` : '';
    const url = `${API_URL}/api/meetings${queryString}`;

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

function getTags() {
  return new Promise((resolve, reject) => {
    http.get(`${API_URL}/api/meetings/tags`, (res) => {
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

function postMeeting(data) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify(data);
    const options = {
      hostname: 'localhost',
      port: 4000,
      path: '/api/meetings',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = http.request(options, (res) => {
      if (res.statusCode !== 201) {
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
    });
    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

async function runTests() {
  console.log("==================================================");
  console.log("Running Tags API Integration Tests...");
  console.log("API URL:", API_URL);

  try {
    // Test Case 1: Fetch unique tags list
    console.log("\n[Test 1] Fetch unique tags...");
    const tags = await getTags();
    console.log("- Retrieved tags:", tags);
    if (!Array.isArray(tags) || tags.length === 0) {
      throw new Error("Expected a list of unique tags, got empty or non-array.");
    }
    const expectedSomeTags = ['internal', 'engineering', 'planning', 'customer'];
    for (const t of expectedSomeTags) {
      if (!tags.includes(t)) {
        throw new Error(`Expected tag list to include '${t}'`);
      }
    }
    console.log("✅ [Test 1] Passed!");

    // Test Case 2: Filter by a tag ("engineering")
    console.log("\n[Test 2] Filter meetings by tag 'engineering'...");
    const engMeetings = await getMeetings(null, 'engineering');
    console.log(`- Retrieved ${engMeetings.length} engineering meetings.`);
    for (const m of engMeetings) {
      console.log(`  - Title: "${m.title}", Tags: [${m.tags.join(', ')}]`);
      if (!m.tags.includes('engineering')) {
        throw new Error(`Meeting "${m.title}" does not contain tag 'engineering'`);
      }
    }
    if (engMeetings.length === 0) {
      throw new Error("Expected at least one engineering meeting");
    }
    console.log("✅ [Test 2] Passed!");

    // Test Case 3: Filter by a nonexistent tag
    console.log("\n[Test 3] Filter by non-existent tag 'xyz123'...");
    const emptyMeetings = await getMeetings(null, 'xyz123');
    console.log(`- Retrieved ${emptyMeetings.length} meetings.`);
    if (emptyMeetings.length !== 0) {
      throw new Error(`Expected 0 meetings, got ${emptyMeetings.length}`);
    }
    console.log("✅ [Test 3] Passed!");

    // Test Case 4: Combine search query and tag filter
    console.log("\n[Test 4] Combine search 'Sync' and tag 'engineering'...");
    const filteredMeetings = await getMeetings('Sync', 'engineering');
    console.log(`- Retrieved ${filteredMeetings.length} meetings.`);
    for (const m of filteredMeetings) {
      console.log(`  - Title: "${m.title}", Tags: [${m.tags.join(', ')}]`);
      if (!m.title.toLowerCase().includes('sync') && !m.body.toLowerCase().includes('sync')) {
        throw new Error(`Meeting does not match search term 'Sync'`);
      }
      if (!m.tags.includes('engineering')) {
        throw new Error(`Meeting does not contain tag 'engineering'`);
      }
    }
    console.log("✅ [Test 4] Passed!");

    // Test Case 5: Create a new meeting with tags and verify
    console.log("\n[Test 5] Create a new meeting note with tags...");
    const newMeetingData = {
      title: 'Automated Tag Test Meeting',
      body: 'This is a test note for verifying tags functionality.',
      meetingDate: new Date().toISOString(),
      tags: ['test-tag-1', 'test-tag-2']
    };
    const created = await postMeeting(newMeetingData);
    console.log(`- Created meeting with ID: ${created.id}`);
    if (!created.tags || created.tags.length !== 2 || !created.tags.includes('test-tag-1')) {
      throw new Error("Saved tags do not match expected tags");
    }
    
    // Check if new tags are listed in tags endpoint
    const updatedTags = await getTags();
    if (!updatedTags.includes('test-tag-1') || !updatedTags.includes('test-tag-2')) {
      throw new Error("New tags were not added to the unique tags endpoint list");
    }
    console.log("- New tags verified in global tags list.");
    console.log("✅ [Test 5] Passed!");

    console.log("\n🎉 ALL TAGS TESTS PASSED SUCCESSFULLY!");
    process.exit(0);
  } catch (error) {
    console.error("\n❌ TEST FAILED:", error.message);
    process.exit(1);
  }
}

runTests();
