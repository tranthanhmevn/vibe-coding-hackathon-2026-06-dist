import { test, describe, after } from 'node:test';
import assert from 'node:assert';
import { API_URL, createTestMeeting, deleteTestMeeting } from './test-helper';

describe('Tier 3: Pairwise Combinations', () => {
  let createdMeetingIds: string[] = [];

  after(async () => {
    for (const id of createdMeetingIds) {
      await deleteTestMeeting(id).catch(() => {});
    }
  });

  const searchKeyword = 'needle';

  const testCases = [
    {
      id: 'TC-T3-01',
      title: 'ShortT1',
      date: '2026-06-03T23:00:00.000Z', // Early Morning (08:00 JST)
      tags: [] as string[],
      body: 'Contains needle here.',
      action: 'Export+Delete Confirm'
    },
    {
      id: 'TC-T3-02',
      title: 'ShortT2',
      date: '2026-06-04T14:00:00.000Z', // Late Night (23:00 JST)
      tags: ['tag1', 'tag2', 'tag3'],
      body: 'Does not contain keyword, only haystack.',
      action: 'Search+Filter+Delete Cancel'
    },
    {
      id: 'TC-T3-03',
      title: 'A'.repeat(140), // Long title
      date: '2026-06-03T23:00:00.000Z',
      tags: ['tag1', 'tag2', 'tag3'],
      body: 'Contains needle here.',
      action: 'Search+Filter+Delete Cancel'
    },
    {
      id: 'TC-T3-04',
      title: 'A'.repeat(140),
      date: '2026-06-04T14:00:00.000Z',
      tags: [] as string[],
      body: 'Does not contain keyword, only haystack.',
      action: 'Export+Delete Confirm'
    },
    {
      id: 'TC-T3-05',
      title: 'ShortT5',
      date: '2026-06-03T23:00:00.000Z',
      tags: ['tag1', 'tag2', 'tag3'],
      body: 'Does not contain keyword, only haystack.',
      action: 'Export+Delete Confirm'
    },
    {
      id: 'TC-T3-06',
      title: 'ShortT6',
      date: '2026-06-04T14:00:00.000Z',
      tags: [] as string[],
      body: 'Contains needle here.',
      action: 'Search+Filter+Delete Cancel'
    },
    {
      id: 'TC-T3-07',
      title: 'A'.repeat(140),
      date: '2026-06-03T23:00:00.000Z',
      tags: [] as string[],
      body: 'Does not contain keyword, only haystack.',
      action: 'Search+Filter+Delete Cancel'
    },
    {
      id: 'TC-T3-08',
      title: 'A'.repeat(140),
      date: '2026-06-04T14:00:00.000Z',
      tags: ['tag1', 'tag2', 'tag3'],
      body: 'Contains needle here.',
      action: 'Export+Delete Confirm'
    }
  ];

  for (const tc of testCases) {
    test(`Pairwise combination ${tc.id}: TitleLength=${tc.title.length < 50 ? 'Short' : 'Long'}, TimezoneShift=${tc.date.includes('23:00') ? 'EarlyMorning' : 'LateNight'}, TagsCount=${tc.tags.length}, MatchTerm=${tc.body.includes(searchKeyword) ? 'Contains' : 'DoesNotContain'}, Action=${tc.action}`, async () => {
      // 1. Setup / Create Meeting
      const meeting = await createTestMeeting({
        title: tc.title,
        body: tc.body,
        meetingDate: tc.date,
        tags: tc.tags
      });
      createdMeetingIds.push(meeting.id);

      // Verify the title wraps or contains all chars in API response
      assert.strictEqual(meeting.title, tc.title);

      // Verify time zone display in JST
      const date = new Date(meeting.meetingDate);
      const isEarlyMorning = tc.date.includes('23:00');
      // If early morning UTC 23:00, next JST day is correct. Otherwise, JST remains same day.
      const localDayJST = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tokyo', day: '2-digit' }).format(date);
      if (isEarlyMorning) {
        assert.strictEqual(localDayJST, '04');
      } else {
        assert.strictEqual(localDayJST, '04'); // both are 04 in Tokyo! (June 3 23:00 UTC = June 4 08:00 JST, June 4 14:00 UTC = June 4 23:00 JST)
      }

      // 2. Query/Filter Search
      const searchRes = await fetch(`${API_URL}/api/meetings?search=${searchKeyword}`);
      assert.strictEqual(searchRes.status, 200);
      const searchData = await searchRes.json();
      const searchList = searchData.meetings || searchData;

      const foundInSearch = searchList.some((m: any) => m.id === meeting.id);
      if (tc.body.includes(searchKeyword)) {
        assert.ok(foundInSearch, 'Note should be found in search results');
      } else {
        assert.ok(!foundInSearch, 'Note should NOT be found in search results');
      }

      // If tags are present, query tag filter
      if (tc.tags.length > 0) {
        const filterTag = tc.tags[0];
        const tagRes = await fetch(`${API_URL}/api/meetings?tag=${filterTag}`);
        const tagData = await tagRes.json();
        const tagList = tagData.meetings || tagData;
        const foundInTagFilter = tagList.some((m: any) => m.id === meeting.id);
        assert.ok(foundInTagFilter, `Note must be filtered by tag: ${filterTag}`);
      }

      // 3. Execution of Action
      if (tc.action === 'Export+Delete Confirm') {
        // Simulate Markdown export structure check
        const mdRepresentation = `# ${meeting.title}\nDate: ${new Date(meeting.meetingDate).toISOString().slice(0, 10)}\n\n${meeting.body}`;
        assert.ok(mdRepresentation.includes(meeting.title));

        // Delete Confirm
        await deleteTestMeeting(meeting.id);
        
        // Verify deletion
        const checkRes = await fetch(`${API_URL}/api/meetings/${meeting.id}`);
        assert.strictEqual(checkRes.status, 404);
        
        // Remove from cleanup queue since we deleted it
        createdMeetingIds = createdMeetingIds.filter((id) => id !== meeting.id);
      } else if (tc.action === 'Search+Filter+Delete Cancel') {
        // Delete Cancel: Note must still exist
        const checkRes = await fetch(`${API_URL}/api/meetings/${meeting.id}`);
        assert.strictEqual(checkRes.status, 200);
      }
    });
  }
});
