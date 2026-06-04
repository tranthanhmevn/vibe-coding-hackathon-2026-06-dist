process.env.TZ = 'Asia/Tokyo';
const fs = require('fs');
const path = require('path');

// 1. Read app/web/lib/api.ts
const apiCodePath = path.join(__dirname, '../lib/api.ts');
if (!fs.existsSync(apiCodePath)) {
  console.error(`Error: Cannot find api.ts at ${apiCodePath}`);
  process.exit(1);
}

const apiCode = fs.readFileSync(apiCodePath, 'utf8');

// 2. Extract function bodies using bracket counting
function extractFunction(code, functionName) {
  const startIndex = code.indexOf(`export function ${functionName}`);
  if (startIndex === -1) {
    throw new Error(`Could not find function ${functionName}`);
  }
  
  // Find matching parentheses for the function parameters
  const firstParenIndex = code.indexOf('(', startIndex);
  let parenCount = 1;
  let index = firstParenIndex + 1;
  while (parenCount > 0 && index < code.length) {
    if (code[index] === '(') parenCount++;
    else if (code[index] === ')') parenCount--;
    index++;
  }
  
  // Find the first '{' after the parameters closing parenthesis
  const firstBraceIndex = code.indexOf('{', index);
  let braceCount = 1;
  index = firstBraceIndex + 1;
  while (braceCount > 0 && index < code.length) {
    if (code[index] === '{') braceCount++;
    else if (code[index] === '}') braceCount--;
    index++;
  }
  return code.slice(firstBraceIndex + 1, index - 1);
}

try {
  const formatDateBody = extractFunction(apiCode, 'formatDate');
  const convertToMarkdownBody = extractFunction(apiCode, 'convertToMarkdown');

  const formatDate = new Function('isoString', formatDateBody);
  const convertToMarkdown = new Function('meeting', `
    const formatDate = ${formatDate.toString()};
    ${convertToMarkdownBody}
  `);

  console.log("--------------------------------------------------");
  console.log("Running Markdown Export Tests inside Web Container...");
  console.log("--------------------------------------------------");

  // Test Case 1: Complete Meeting Note with Tags
  const testMeeting1 = {
    title: "Weekly Sprint Sync & Planning",
    meetingDate: "2026-06-01T08:00:00+09:00",
    body: "Discuss next sprint items:\n1. Fix date bugs\n2. Add tags filter\n3. Export markdown",
    tags: ["project-vibe", "customer-sync"]
  };

  const md1 = convertToMarkdown(testMeeting1);
  console.log("Test Case 1 (With tags) generated markdown:\n");
  console.log(md1);
  console.log("--------------------------------------------------");

  // Assertions for Test Case 1
  if (!md1.includes('title: "Weekly Sprint Sync & Planning"')) {
    throw new Error("Test Case 1 Failed: YAML frontmatter title is incorrect.");
  }
  if (!md1.includes('date: 2026-06-01')) {
    throw new Error("Test Case 1 Failed: YAML frontmatter date is incorrect.");
  }
  if (!md1.includes('  - project-vibe') || !md1.includes('  - customer-sync')) {
    throw new Error("Test Case 1 Failed: YAML frontmatter tags list is incorrect.");
  }
  if (!md1.includes('# Weekly Sprint Sync & Planning')) {
    throw new Error("Test Case 1 Failed: Header 1 title is incorrect.");
  }
  if (!md1.includes('- **Tags:** #project-vibe #customer-sync')) {
    throw new Error("Test Case 1 Failed: Tag list in body is incorrect.");
  }
  if (!md1.includes('Discuss next sprint items:')) {
    throw new Error("Test Case 1 Failed: Body content is incorrect.");
  }
  console.log("✅ Test Case 1 Passed!");

  // Test Case 2: Meeting Note without Tags
  const testMeeting2 = {
    title: "Simple Chat",
    meetingDate: "2026-06-02T10:00:00.000Z",
    body: "Just a casual catchup.",
    tags: []
  };

  const md2 = convertToMarkdown(testMeeting2);
  console.log("\nTest Case 2 (Without tags) generated markdown:\n");
  console.log(md2);
  console.log("--------------------------------------------------");

  // Assertions for Test Case 2
  if (!md2.includes('title: "Simple Chat"')) {
    throw new Error("Test Case 2 Failed: YAML frontmatter title is incorrect.");
  }
  if (md2.includes('tags:')) {
    throw new Error("Test Case 2 Failed: Should not include tags frontmatter when empty.");
  }
  if (md2.includes('**Tags:**')) {
    throw new Error("Test Case 2 Failed: Should not include tags body label when empty.");
  }
  console.log("✅ Test Case 2 Passed!");

  // Test Case 3: Title with Quotes (verifying JSON.stringify handling in frontmatter)
  const testMeeting3 = {
    title: 'Client "Important" Kickoff',
    meetingDate: "2026-06-03T15:00:00.000Z",
    body: "Discussing requirements.",
    tags: ["kickoff"]
  };

  const md3 = convertToMarkdown(testMeeting3);
  console.log("\nTest Case 3 (Quotes in title) generated markdown:\n");
  console.log(md3);
  console.log("--------------------------------------------------");

  // Assertions for Test Case 3
  if (!md3.includes('title: "Client \\"Important\\" Kickoff"')) {
    throw new Error("Test Case 3 Failed: Quotes in YAML frontmatter title not escaped correctly.");
  }
  console.log("✅ Test Case 3 Passed!");

  console.log("\n🎉 ALL TESTS PASSED SUCCESSFULLY!");
  process.exit(0);

} catch (error) {
  console.error("\n❌ Test Suite Failed with error:", error);
  process.exit(1);
}
