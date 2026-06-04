import { test, describe } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

// Markdown generation function expected logic
function generateMarkdown(meeting: {
  title: string;
  meetingDate: string;
  tags?: Array<{ name: string } | string>;
  body: string;
}): string {
  const dateStr = new Date(meeting.meetingDate).toISOString().slice(0, 10);
  const tagList = meeting.tags
    ? meeting.tags.map((t) => (typeof t === 'string' ? t : t.name)).join(', ')
    : '';
  
  return [
    `# ${meeting.title}`,
    `Date: ${dateStr}`,
    `Tags: ${tagList}`,
    '',
    meeting.body
  ].join('\n');
}

// File name sanitization expected logic
function sanitizeFilename(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_') // replace non-alphanumeric with underscores
    .replace(/^_+|_+$/g, '')      // trim underscores
    + '.md';
}

describe('Feature 5: Markdown Export', () => {
  describe('Tier 1: Core Functionality (Happy Path)', () => {
    test('TC-F5-T1-01 & TC-F5-T1-02: Markdown formatting includes Title, Date, Tags, and Body', () => {
      const mockMeeting = {
        title: 'Project Kickoff Meeting',
        meetingDate: '2026-06-04T08:00:00.000Z',
        tags: ['kickoff', 'customer-x'],
        body: 'We discussed project timelines and deliverables.'
      };

      const md = generateMarkdown(mockMeeting);
      
      assert.ok(md.startsWith('# Project Kickoff Meeting'), 'Should start with H1 title');
      assert.ok(md.includes('Date: 2026-06-04'), 'Should include formatted date');
      assert.ok(md.includes('Tags: kickoff, customer-x'), 'Should list all tags');
      assert.ok(md.endsWith('We discussed project timelines and deliverables.'), 'Should end with body content');
    });

    test('TC-F5-T1-03: Frontend detail page contains copy markdown button', () => {
      const pagePath = path.resolve(__dirname, '../../../web/app/meetings/[id]/page.tsx');
      assert.ok(fs.existsSync(pagePath));
      const code = fs.readFileSync(pagePath, 'utf8');

      // Expected to fail until copy markdown is implemented
      assert.ok(
        code.includes('Copy Markdown') || code.includes('copyToClipboard') || code.includes('clipboard'),
        'Copy Markdown button or function should be defined in component'
      );
    });

    test('TC-F5-T1-04: Frontend detail page contains download markdown button', () => {
      const pagePath = path.resolve(__dirname, '../../../web/app/meetings/[id]/page.tsx');
      assert.ok(fs.existsSync(pagePath));
      const code = fs.readFileSync(pagePath, 'utf8');

      // Expected to fail until download markdown is implemented
      assert.ok(
        code.includes('Download Markdown') || code.includes('download') || code.includes('Blob'),
        'Download Markdown link or action should be defined in component'
      );
    });

    test('TC-F5-T1-05: Raw Markdown structure is preserved in note body during export', () => {
      const rawMarkdownBody = '## Action Items\n- [ ] Task 1\n- [ ] Task 2\n\n```js\nconsole.log("hello");\n```';
      const mockMeeting = {
        title: 'Tech Sync',
        meetingDate: '2026-06-04T12:00:00.000Z',
        tags: [],
        body: rawMarkdownBody
      };

      const md = generateMarkdown(mockMeeting);
      assert.ok(md.includes(rawMarkdownBody), 'Raw markdown symbols in body should be preserved exactly');
    });
  });

  describe('Tier 2: Boundary & Exception Handling', () => {
    test('TC-F5-T2-01: File name sanitization removes special characters and replaces spaces with underscores', () => {
      const title1 = 'Sprint Review / Retrospective - Jun\'26: "Critical"?';
      const title2 = '  Space  Trim  Test  ';
      
      assert.strictEqual(sanitizeFilename(title1), 'sprint_review_retrospective_jun_26_critical.md');
      assert.strictEqual(sanitizeFilename(title2), 'space_trim_test.md');
    });

    test('TC-F5-T2-02: Export works when body is empty and tags are missing/empty', () => {
      const mockMeeting = {
        title: 'Empty Note',
        meetingDate: '2026-06-04T00:00:00.000Z',
        tags: [],
        body: ''
      };

      const md = generateMarkdown(mockMeeting);
      
      assert.ok(md.includes('# Empty Note'));
      assert.ok(md.includes('Date: 2026-06-04'));
      assert.ok(md.includes('Tags: '));
    });

    test('TC-F5-T2-03: Clipboard fallback / error notification in component', () => {
      const pagePath = path.resolve(__dirname, '../../../web/app/meetings/[id]/page.tsx');
      const code = fs.readFileSync(pagePath, 'utf8');

      // We expect the clipboard copy logic to catch errors (permission errors) and notify or print message
      assert.ok(
        code.includes('catch') || code.includes('alert') || code.includes('toast') || code.includes('Error'),
        'Clipboard operations should handle error catching'
      );
    });

    test('TC-F5-T2-04: Giant note markdown export behaves correctly', () => {
      const giantBody = 'word '.repeat(100000);
      const mockMeeting = {
        title: 'Mega Meeting',
        meetingDate: '2026-06-04T12:00:00.000Z',
        tags: ['scale'],
        body: giantBody
      };

      const md = generateMarkdown(mockMeeting);
      assert.strictEqual(md.length > 500000, true);
      assert.ok(md.includes('Tags: scale'));
    });

    test('TC-F5-T2-05: HTML script tags in body are preserved as raw characters (XSS safety)', () => {
      const xssBody = '<script>alert("hack")</script>';
      const mockMeeting = {
        title: 'Security Audit',
        meetingDate: '2026-06-04T12:00:00.000Z',
        tags: ['security'],
        body: xssBody
      };

      const md = generateMarkdown(mockMeeting);
      assert.ok(md.includes(xssBody), 'XSS payload must be kept as raw text in markdown and not executed/stripped');
    });
  });
});
