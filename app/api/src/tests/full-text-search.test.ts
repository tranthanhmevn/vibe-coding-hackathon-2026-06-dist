import { test, describe, after } from 'node:test';
import assert from 'node:assert';
import { API_URL, createTestMeeting, deleteTestMeeting } from './test-helper';

describe('Feature 4: Full-Text Search inside Note Body', () => {
  let createdMeetingIds: string[] = [];

  after(async () => {
    for (const id of createdMeetingIds) {
      await deleteTestMeeting(id).catch(() => {});
    }
  });

  describe('Tier 1: Core Functionality (Happy Path)', () => {
    test('TC-F4-T1-01: Input keyword present in note bodies returns matching notes', async () => {
      const keyword = `uniqueKey-${Date.now()}`;
      const m1 = await createTestMeeting({
        title: 'Meeting Alpha',
        body: `We need to discuss ${keyword} in detail.`,
        meetingDate: new Date().toISOString()
      });
      createdMeetingIds.push(m1.id);

      const m2 = await createTestMeeting({
        title: 'Meeting Beta',
        body: 'Just a regular status report.',
        meetingDate: new Date().toISOString()
      });
      createdMeetingIds.push(m2.id);

      const res = await fetch(`${API_URL}/api/meetings?search=${keyword}`);
      assert.strictEqual(res.status, 200);
      const data = await res.json();
      
      const meetings = data.meetings || data;
      assert.ok(Array.isArray(meetings));
      
      const containsM1 = meetings.some((m: any) => m.id === m1.id);
      const containsM2 = meetings.some((m: any) => m.id === m2.id);

      assert.ok(containsM1, 'Should return note containing keyword');
      assert.ok(!containsM2, 'Should NOT return note without keyword');
    });

    test('TC-F4-T1-02: Input keyword not present returns empty list or total=0', async () => {
      const keyword = `absentKey-${Date.now()}`;
      const res = await fetch(`${API_URL}/api/meetings?search=${keyword}`);
      assert.strictEqual(res.status, 200);
      const data = await res.json();
      
      const meetings = data.meetings || data;
      const total = data.total !== undefined ? data.total : meetings.length;
      
      assert.strictEqual(meetings.length, 0);
      assert.strictEqual(total, 0);
    });

    test('TC-F4-T1-03: Keyword occurrences are highlighted in body/preview', async () => {
      const keyword = `highlight-${Date.now()}`;
      const m = await createTestMeeting({
        title: 'Highlight test note',
        body: `This contains ${keyword} inside the body.`,
        meetingDate: new Date().toISOString()
      });
      createdMeetingIds.push(m.id);

      const res = await fetch(`${API_URL}/api/meetings?search=${keyword}`);
      const data = await res.json();
      const meetings = data.meetings || data;
      
      const found = meetings.find((x: any) => x.id === m.id);
      assert.ok(found);
      
      // The API or component should wrap keyword in <mark> tag
      const bodyWithHighlight = found.body || '';
      assert.ok(
        bodyWithHighlight.includes(`<mark>${keyword}</mark>`) || 
        bodyWithHighlight.toLowerCase().includes('<mark>'),
        'Search results should highlight matching keyword in HTML'
      );
    });

    test('TC-F4-T1-04: Paginated results contain pagination metadata (total, page, limit)', async () => {
      // Create 6 notes containing the same keyword to trigger pagination (since limit=5 by default)
      const keyword = `paginated-${Date.now()}`;
      for (let i = 0; i < 6; i++) {
        const m = await createTestMeeting({
          title: `Paginated Note ${i}`,
          body: `Keyword match: ${keyword}`,
          meetingDate: new Date().toISOString()
        });
        createdMeetingIds.push(m.id);
      }

      const res = await fetch(`${API_URL}/api/meetings?search=${keyword}&page=1&limit=5`);
      assert.strictEqual(res.status, 200);
      const data = await res.json();

      assert.strictEqual(data.page, 1, 'Page should be 1');
      assert.strictEqual(data.limit, 5, 'Limit should be 5');
      assert.ok(data.total >= 6, 'Total should be at least 6');
      assert.strictEqual(data.meetings.length, 5, 'Should return exactly 5 notes on page 1');
    });

    test('TC-F4-T1-05: Requesting page 2 returns remaining notes', async () => {
      const keyword = `paginated-${Date.now()}`;
      // Create 6 notes
      for (let i = 0; i < 6; i++) {
        const m = await createTestMeeting({
          title: `Page 2 Note ${i}`,
          body: `Keyword match: ${keyword}`,
          meetingDate: new Date().toISOString()
        });
        createdMeetingIds.push(m.id);
      }

      const res = await fetch(`${API_URL}/api/meetings?search=${keyword}&page=2&limit=5`);
      assert.strictEqual(res.status, 200);
      const data = await res.json();

      assert.strictEqual(data.page, 2, 'Page should be 2');
      assert.strictEqual(data.meetings.length, data.total - 5, 'Should return remaining notes on page 2');
    });
  });

  describe('Tier 2: Boundary & Exception Handling', () => {
    test('TC-F4-T2-01: Search is case-insensitive', async () => {
      const keyword = 'CASEINSENSITIVE';
      const m = await createTestMeeting({
        title: 'Case note',
        body: 'This contains caseinsensitive string.',
        meetingDate: new Date().toISOString()
      });
      createdMeetingIds.push(m.id);

      const res = await fetch(`${API_URL}/api/meetings?search=${keyword}`);
      const data = await res.json();
      const meetings = data.meetings || data;
      
      assert.ok(meetings.some((x: any) => x.id === m.id), 'Uppercase search query should match lowercase body word');
    });

    test('TC-F4-T2-02: Special regex characters do not crash the search API', async () => {
      const specialQueries = ['.*', '?', '\\', '[]'];
      for (const q of specialQueries) {
        const res = await fetch(`${API_URL}/api/meetings?search=${encodeURIComponent(q)}`);
        assert.strictEqual(res.status, 200, `Search for '${q}' should not cause a crash`);
        const data = await res.json();
        const meetings = data.meetings || data;
        assert.ok(Array.isArray(meetings));
      }
    });

    test('TC-F4-T2-03: Next button limit boundary (when page = last page)', async () => {
      const keyword = `pagLimit-${Date.now()}`;
      const m = await createTestMeeting({
        title: 'Single paginated limit note',
        body: `Match ${keyword}`,
        meetingDate: new Date().toISOString()
      });
      createdMeetingIds.push(m.id);

      // Fetch last page (page 1 is last page because there is only 1 match)
      const res = await fetch(`${API_URL}/api/meetings?search=${keyword}&page=1&limit=5`);
      const data = await res.json();
      
      // On the frontend, next page should be disabled.
      // We can assert that page * limit >= total, which means it's the last page.
      assert.ok(data.page * data.limit >= data.total);
    });

    test('TC-F4-T2-04: Highlight truncation around search term matches (late keyword)', async () => {
      const keyword = `lateKeyword-${Date.now()}`;
      const longBody = 'A '.repeat(1000) + ` ${keyword} ` + 'B '.repeat(1000);
      const m = await createTestMeeting({
        title: 'Long body note',
        body: longBody,
        meetingDate: new Date().toISOString()
      });
      createdMeetingIds.push(m.id);

      const res = await fetch(`${API_URL}/api/meetings?search=${keyword}`);
      const data = await res.json();
      const meetings = data.meetings || data;
      const found = meetings.find((x: any) => x.id === m.id);
      
      assert.ok(found);
      
      // If preview truncation is implemented in backend/API returned body,
      // it should be shorter than the original 2000+ char body
      const preview = found.body || '';
      assert.ok(preview.length < longBody.length, 'Body/preview should be truncated for large texts');
      assert.ok(preview.includes(keyword), 'Truncated preview must still contain the highlighted keyword');
    });

    test('TC-F4-T2-05: Empty or whitespace-only query behaves as search reset', async () => {
      // First get all meetings
      const resAll = await fetch(`${API_URL}/api/meetings`);
      const allMeetings = await resAll.json();
      const totalAll = allMeetings.total !== undefined ? allMeetings.total : allMeetings.length;

      // Query with spaces only
      const resSpaces = await fetch(`${API_URL}/api/meetings?search=%20%20%20`);
      const spacesData = await resSpaces.json();
      const totalSpaces = spacesData.total !== undefined ? spacesData.total : (spacesData.meetings || spacesData).length;

      assert.strictEqual(totalSpaces, totalAll, 'Whitespace-only search should return all notes');
    });
  });
});
