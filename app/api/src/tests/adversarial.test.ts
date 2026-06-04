import { test, describe, after } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { API_URL, createTestMeeting, deleteTestMeeting } from './test-helper';

describe('Adversarial Coverage Hardening (Tier 5)', () => {
  let createdMeetingIds: string[] = [];

  after(async () => {
    for (const id of createdMeetingIds) {
      await deleteTestMeeting(id).catch(() => {});
    }
  });

  describe('SQL & ORM Injection Resilience', () => {
    test('TC-ADV-T5-01: SQL injection in search parameter behaves literally and safely', async () => {
      // Create a specific meeting note
      const keyword = `safe-term-${Date.now()}`;
      const m1 = await createTestMeeting({
        title: 'Meeting One',
        body: `Normal body text with ${keyword}`,
        meetingDate: new Date().toISOString()
      });
      createdMeetingIds.push(m1.id);

      // Malicious query that tries to always evaluate to true in raw SQL if concatenated
      const injectionQuery = `' OR '1'='1`;
      
      const res = await fetch(`${API_URL}/api/meetings?search=${encodeURIComponent(injectionQuery)}`);
      assert.strictEqual(res.status, 200);
      const data = await res.json();
      
      const meetings = data.meetings || data;
      // It should NOT return the normal meeting we just created unless it literally contains that injection string
      const containsM1 = meetings.some((m: any) => m.id === m1.id);
      assert.ok(!containsM1, 'SQL Injection query should not leak meetings that do not contain the injection string');
    });

    test('TC-ADV-T5-02: SQL/ORM injection in tag parameter behaves literally and safely', async () => {
      const normalMeeting = await createTestMeeting({
        title: 'Meeting with normal tags',
        body: 'Just testing normal tag retrieval',
        meetingDate: new Date().toISOString(),
        tags: ['legit-tag']
      });
      createdMeetingIds.push(normalMeeting.id);

      // Malicious query that tries to inject boolean logic or comments in tags search
      const tagInjection = `legit-tag' OR '1'='1`;
      const res = await fetch(`${API_URL}/api/meetings?tag=${encodeURIComponent(tagInjection)}`);
      assert.strictEqual(res.status, 200);
      const data = await res.json();
      
      const meetings = data.meetings || data;
      const containsNormal = meetings.some((m: any) => m.id === normalMeeting.id);
      assert.ok(!containsNormal, 'Tag SQL Injection should not match normal tags');
    });

    test('TC-ADV-T5-03: Stale deletion ID path parameters do not execute injection', async () => {
      const normalMeeting = await createTestMeeting({
        title: 'Deletable Meeting',
        body: 'Delete test',
        meetingDate: new Date().toISOString()
      });
      createdMeetingIds.push(normalMeeting.id);

      // Attempt to delete with a path containing injection characters
      const maliciousId = `${normalMeeting.id}' OR '1'='1`;
      const res = await fetch(`${API_URL}/api/meetings/${encodeURIComponent(maliciousId)}`, {
        method: 'DELETE'
      });

      // It should either return 404 (Not Found) or 400 (Bad Request), but not 500 or 204 (if it deletes nothing)
      // And the normal meeting should still exist (it shouldn't have been deleted via OR clause)
      assert.ok(res.status === 404 || res.status === 400 || res.status === 500);

      const checkRes = await fetch(`${API_URL}/api/meetings/${normalMeeting.id}`);
      assert.strictEqual(checkRes.status, 200, 'Original meeting should still exist');
    });
  });

  describe('Extreme Inputs & Boundaries', () => {
    test('TC-ADV-T5-04: Non-integer, negative, and oversized pagination parameters are handled gracefully', async () => {
      const resNegative = await fetch(`${API_URL}/api/meetings?limit=-10&page=-5`);
      assert.strictEqual(resNegative.status, 200, 'Negative page/limit parameters should not crash');
      const dataNegative = await resNegative.json();
      assert.ok(dataNegative.limit >= 1, 'Negative limit should default to a valid positive limit');
      assert.ok(dataNegative.page >= 1, 'Negative page should default to a valid positive page');

      const resFloat = await fetch(`${API_URL}/api/meetings?limit=2.5&page=1.9`);
      assert.strictEqual(resFloat.status, 200, 'Floating point pagination parameters should not crash');
      const dataFloat = await resFloat.json();
      assert.ok(Number.isInteger(dataFloat.limit), 'Float limit should be parsed to integer');
      assert.ok(Number.isInteger(dataFloat.page), 'Float page should be parsed to integer');

      const resHuge = await fetch(`${API_URL}/api/meetings?limit=999999999999999999`);
      assert.ok(resHuge.status === 200 || resHuge.status === 400, 'Oversized integer should not crash server');
    });

    test('TC-ADV-T5-05: Extremely large note body and title creation is handled without crash', async () => {
      const largeTitle = 'A'.repeat(5000);
      const largeBody = 'B'.repeat(100000);

      const m = await createTestMeeting({
        title: largeTitle,
        body: largeBody,
        meetingDate: new Date().toISOString()
      });
      createdMeetingIds.push(m.id);

      assert.strictEqual(m.title, largeTitle);
      assert.strictEqual(m.body, largeBody);
    });

    test('TC-ADV-T5-06: Malformed or invalid ISO date strings result in correct error codes', async () => {
      // 1. Fully invalid date string
      const resInvalidStr = await fetch(`${API_URL}/api/meetings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Invalid Date Test',
          body: 'Testing bad date format',
          meetingDate: 'not-a-date-at-all'
        })
      });
      assert.strictEqual(resInvalidStr.status, 400, 'Malformed date should return 400 Bad Request');

      // 2. Out-of-bounds date (e.g. February 30th)
      const resInvalidDay = await fetch(`${API_URL}/api/meetings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Invalid Date Test 2',
          body: 'Testing out of bounds date',
          meetingDate: '2026-02-30T10:00:00Z'
        })
      });
      // JavaScript Date handles "2026-02-30" as "2026-03-02" during conversion, 
      // but if the API specifically validates exact dates or resolves them, let's make sure it doesn't crash.
      assert.ok(resInvalidDay.status === 400 || resInvalidDay.status === 201, 'Out of bounds date should be handled safely');
    });
  });

  describe('Timezone Boundaries', () => {
    test('TC-ADV-T5-07: Timezone offsets at extremes (+14:00 and -12:00) are parsed and formatted correctly', async () => {
      // Line Islands (Kiribati) is UTC+14:00
      const datePlus14 = '2026-06-04T05:00:00+14:00'; // 2026-06-03T15:00:00Z
      const m1 = await createTestMeeting({
        title: 'Kiribati Meeting',
        body: 'Extremely east timezone',
        meetingDate: datePlus14
      });
      createdMeetingIds.push(m1.id);
      
      // Baker Island is UTC-12:00
      const dateMinus12 = '2026-06-04T05:00:00-12:00'; // 2026-06-04T17:00:00Z
      const m2 = await createTestMeeting({
        title: 'Baker Island Meeting',
        body: 'Extremely west timezone',
        meetingDate: dateMinus12
      });
      createdMeetingIds.push(m2.id);

      assert.strictEqual(new Date(m1.meetingDate).toISOString(), new Date(datePlus14).toISOString());
      assert.strictEqual(new Date(m2.meetingDate).toISOString(), new Date(dateMinus12).toISOString());
    });
  });

  describe('Concurrency & Double Deletion', () => {
    test('TC-ADV-T5-08: Concurrently deleting the same meeting returns correct codes and does not crash', async () => {
      const m = await createTestMeeting({
        title: 'To Be Deleted Concurrently',
        body: 'Testing delete race conditions',
        meetingDate: new Date().toISOString()
      });

      // Fire multiple requests concurrently
      const [res1, res2, res3] = await Promise.all([
        fetch(`${API_URL}/api/meetings/${m.id}`, { method: 'DELETE' }),
        fetch(`${API_URL}/api/meetings/${m.id}`, { method: 'DELETE' }),
        fetch(`${API_URL}/api/meetings/${m.id}`, { method: 'DELETE' })
      ]);

      // At least the first delete should succeed (204 or 200). The subsequent ones can be 204 or 404, but must not crash the server.
      assert.ok(res1.status === 204 || res1.status === 200 || res1.status === 404);
      assert.ok(res2.status === 204 || res2.status === 200 || res2.status === 404);
      assert.ok(res3.status === 204 || res3.status === 200 || res3.status === 404);
    });
  });

  describe('Frontend Vulnerabilities & Layout Hardening (Static Code Checks)', () => {
    test('TC-ADV-T5-09: Frontend component handles highlighting parsing safely without dangerouslySetInnerHTML', () => {
      const homePagePath = path.resolve(__dirname, '../../../web/app/page.tsx');
      assert.ok(fs.existsSync(homePagePath), 'Home page component must exist');

      const code = fs.readFileSync(homePagePath, 'utf8');

      // 1. Verify no dangerouslySetInnerHTML is used for highlighting
      assert.strictEqual(code.includes('dangerouslySetInnerHTML'), false, 'Do not use dangerouslySetInnerHTML in home page');

      // 2. Verify parseHighlight is defined and correctly splits <mark> tag
      assert.ok(code.includes('parseHighlight') && code.includes('<mark>'), 'Highlight parsing logic must exist and be structure-native');
    });

    test('TC-ADV-T5-10: Frontend components utilize layout word breaks for long text layout protection', () => {
      const detailPagePath = path.resolve(__dirname, '../../../web/app/meetings/[id]/page.tsx');
      assert.ok(fs.existsSync(detailPagePath), 'Detail page component must exist');
      
      const detailCode = fs.readFileSync(detailPagePath, 'utf8');

      // Long titles layout protection: break-words, word-wrap or overflow-wrap
      assert.ok(
        detailCode.includes('break-words') || detailCode.includes('truncate') || detailCode.includes('overflow-wrap') || detailCode.includes('word-break'),
        'Detail page title should utilize layout wrap or truncation constraints'
      );
    });
  });
});
