process.env.TZ = 'Asia/Tokyo';
const fs = require('fs');
const path = require('path');

// 1. Read app/web/lib/api.ts and extract the formatDate function body
// Inside the web container, this runs in /app, and the file is in /app/tests/
const apiCodePath = path.join(__dirname, '../lib/api.ts');
if (!fs.existsSync(apiCodePath)) {
  console.error(`Error: Cannot find api.ts at ${apiCodePath}`);
  process.exit(1);
}

const apiCode = fs.readFileSync(apiCodePath, 'utf8');
const formatDateMatch = apiCode.match(/export function formatDate\s*\(\s*isoString\s*:\s*string\s*\)\s*:\s*string\s*\{([\s\S]*?)\}/);

if (!formatDateMatch) {
  console.error("Error: Could not extract body of formatDate from api.ts");
  process.exit(1);
}

// 2. Re-create the formatDate function in this JS sandbox
const formatDateBody = formatDateMatch[1];
const formatDate = new Function('isoString', formatDateBody);

// 3. Test setup
// Meeting date in JST: 2026-06-01T08:00:00+09:00 (Early morning, Monday)
// The database saves this in UTC: 2026-05-31T23:00:00.000Z (Sunday evening)
const inputUtcString = "2026-05-31T23:00:00.000Z";

console.log("--------------------------------------------------");
console.log("Running Date Bug Replication Script inside Web Container...");
console.log("Local Timezone:", process.env.TZ || "System Local (JST is expected in container)");
console.log("Input UTC string from DB:", inputUtcString);

try {
  const result = formatDate(inputUtcString);
  console.log("Formatted output string:", result);

  // If local timezone is Asia/Tokyo (JST, UTC+9) or Asia/Ho_Chi_Minh (ICT, UTC+7),
  // the calendar date of the meeting must be "2026-06-01" (June 1st).
  //
  // BEFORE FIX: formatDate uses .toISOString() which resets local timezone back to UTC,
  // slicing to "2026-05-31" (yesterday).
  if (result === "2026-05-31") {
    console.log("\n❌ BUG REPRODUCED: formatDate sliced the date back to UTC yesterday ('2026-05-31') instead of maintaining the user's local/working calendar date ('2026-06-01')!");
    process.exit(0);
  } else if (result === "2026-06-01") {
    console.log("\n✅ FIX VERIFIED: formatDate correctly parsed and displayed '2026-06-01'!");
    process.exit(0);
  } else {
    console.log(`\n❓ Unexpected date format output: "${result}"`);
    process.exit(1);
  }
} catch (error) {
  console.error("\n💥 Error executing formatDate:", error);
  process.exit(1);
}
