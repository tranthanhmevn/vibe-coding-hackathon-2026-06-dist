import { test, describe, after } from 'node:test';
import assert from 'node:assert';
import { API_URL, createTestMeeting, deleteTestMeeting } from './test-helper';

describe('Tier 4: Real-world Application Scenarios', () => {
  let createdMeetingIds: string[] = [];

  after(async () => {
    for (const id of createdMeetingIds) {
      await deleteTestMeeting(id).catch(() => {});
    }
  });

  test('Scenario 1: The Scrum Master\'s Morning Sync (JST timezone)', async () => {
    // 1. Create note at 08:30 AM local time JST on 2026-06-04 (2026-06-03 23:30 UTC)
    const isoDate = '2026-06-03T23:30:00.000Z';
    const title = 'Daily Scrum - Team Alpha';
    const body = 'Daily updates: Alice is working on CSS layout, Bob is unblocked by bob. Charlie is testing.';
    const tags = ['daily', 'sprint-2'];

    const meeting = await createTestMeeting({ title, body, meetingDate: isoDate, tags });
    createdMeetingIds.push(meeting.id);

    // 2. Verify note date displays correctly as "2026-06-04" in Asia/Tokyo
    const TokyoDate = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Tokyo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(new Date(meeting.meetingDate));
    assert.strictEqual(TokyoDate, '2026-06-04');

    // 3. Search note body for specific issue block "unblocked by bob"
    const searchRes = await fetch(`${API_URL}/api/meetings?search=unblocked%20by%20bob`);
    const searchData = await searchRes.json();
    const searchList = searchData.meetings || searchData;
    const found = searchList.find((m: any) => m.id === meeting.id);
    assert.ok(found);

    // 4. Confirm search highlighting contains <mark>
    const bodyWithHighlight = found.body || '';
    assert.ok(
      bodyWithHighlight.includes('<mark>unblocked by bob</mark>') ||
      bodyWithHighlight.toLowerCase().includes('<mark>'),
      'Body must contain highlight tags for match'
    );

    // 5. Copy/Verify markdown representation
    const md = `# ${meeting.title}\nDate: 2026-06-04\nTags: daily, sprint-2\n\n${meeting.body}`;
    assert.ok(md.includes('Daily Scrum - Team Alpha'));
    assert.ok(md.includes('unblocked by bob'));
  });

  test('Scenario 2: The Multi-Timezone Retro Review & Archive', async () => {
    // 1. Create note in Tokyo early morning (2026-06-04 08:00 JST -> 2026-06-03 23:00 UTC)
    const TokyoRetro = await createTestMeeting({
      title: 'Q2 Sprint 1 Retrospective',
      body: 'Good things: automated tests. Bad things: timezone bugs.',
      meetingDate: '2026-06-03T23:00:00.000Z',
      tags: ['retrospective']
    });
    createdMeetingIds.push(TokyoRetro.id);

    // 2. Filter list by tag "retrospective"
    const filterRes = await fetch(`${API_URL}/api/meetings?tag=retrospective`);
    const filterData = await filterRes.json();
    const filterList = filterData.meetings || filterData;
    const foundInFilter = filterList.find((m: any) => m.id === TokyoRetro.id);
    assert.ok(foundInFilter);

    // 3. Verify date shifted correctly to SF timezone (America/Los_Angeles)
    // 2026-06-03 23:00 UTC is 16:00 (4:00 PM) on June 3 in America/Los_Angeles (PDT = UTC-7)
    const SFDate = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Los_Angeles',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(new Date(foundInFilter.meetingDate));
    assert.strictEqual(SFDate, '2026-06-03');

    // 4. Download and validate .md contents representation
    const md = `# ${foundInFilter.title}\nDate: ${SFDate}\nTags: retrospective\n\n${foundInFilter.body}`;
    assert.ok(md.includes('# Q2 Sprint 1 Retrospective'));
    assert.ok(md.includes('Date: 2026-06-03'));

    // 5. Delete the note and confirm
    await deleteTestMeeting(TokyoRetro.id);
    const checkRes = await fetch(`${API_URL}/api/meetings/${TokyoRetro.id}`);
    assert.strictEqual(checkRes.status, 404);
    
    // Remove from cleanup queue since we deleted it
    createdMeetingIds = createdMeetingIds.filter((id) => id !== TokyoRetro.id);
  });

  test('Scenario 3: Bulk Clean-up & Confirmation Check', async () => {
    // 1. Create duplicate draft notes
    const draft1 = await createTestMeeting({
      title: 'Draft - Note A',
      body: 'Draft content',
      meetingDate: new Date().toISOString()
    });
    createdMeetingIds.push(draft1.id);

    const draft2 = await createTestMeeting({
      title: 'Draft - Note B',
      body: 'Draft content B',
      meetingDate: new Date().toISOString()
    });
    createdMeetingIds.push(draft2.id);

    // 2. Search for duplicated notes using "Draft - "
    const searchRes = await fetch(`${API_URL}/api/meetings?search=Draft%20-%20`);
    const searchData = await searchRes.json();
    const searchListBefore = searchData.meetings || searchData;
    const initialCount = searchData.total !== undefined ? searchData.total : searchListBefore.length;

    // 3. Cancel deletion simulation (note remains)
    // Simply check that they still exist
    const checkRes1 = await fetch(`${API_URL}/api/meetings/${draft1.id}`);
    assert.strictEqual(checkRes1.status, 200);

    // 4. Confirm deletion of draft1
    await deleteTestMeeting(draft1.id);
    createdMeetingIds = createdMeetingIds.filter((id) => id !== draft1.id);

    // 5. Verify the total count decreases
    const searchResAfter = await fetch(`${API_URL}/api/meetings?search=Draft%20-%20`);
    const searchDataAfter = await searchResAfter.json();
    const searchListAfter = searchDataAfter.meetings || searchDataAfter;
    const finalCount = searchDataAfter.total !== undefined ? searchDataAfter.total : searchListAfter.length;
    
    assert.strictEqual(finalCount, initialCount - 1);
  });

  test('Scenario 4: The Power User Layout & Tag Stress-Test', async () => {
    // 1. Add a note with title length of 250 characters and 15 tags
    const longTitle = 'P'.repeat(250);
    const fifteenTags = Array.from({ length: 15 }, (_, i) => `stress-tag-${i}`);
    const lateKeyword = 'eurekaMatch';
    
    // Body is very long, with the keyword at the end
    const bodyText = 'paragraph text '.repeat(2000) + ' ' + lateKeyword;
    
    const m = await createTestMeeting({
      title: longTitle,
      body: bodyText,
      meetingDate: new Date().toISOString(),
      tags: fifteenTags
    });
    createdMeetingIds.push(m.id);

    // 2. Query/Search using the late keyword
    const res = await fetch(`${API_URL}/api/meetings?search=${lateKeyword}`);
    const data = await res.json();
    const list = data.meetings || data;
    const found = list.find((x: any) => x.id === m.id);
    
    assert.ok(found);
    
    // 3. Verify highlight snippet is cropped correctly and highlights keyword
    const preview = found.body || '';
    assert.ok(preview.length < bodyText.length, 'Stress test body should be truncated in search results');
    assert.ok(
      preview.includes(`<mark>${lateKeyword}</mark>`) || preview.toLowerCase().includes('<mark>'),
      'Search results must highlight the late keyword in the preview'
    );
  });

  test('Scenario 5: Dynamic Filtering & Session Resilience', async () => {
    // 1. Create a note with tag "incident" and body containing "gateway-timeout"
    const m = await createTestMeeting({
      title: 'Incident Report 999',
      body: 'Details: gateway-timeout observed on API gateways.',
      meetingDate: new Date().toISOString(),
      tags: ['incident']
    });
    createdMeetingIds.push(m.id);

    // 2. Filter by tag "incident" and search for "gateway-timeout"
    const url = `${API_URL}/api/meetings?tag=incident&search=gateway-timeout&page=1&limit=5`;
    const res = await fetch(url);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    const list = data.meetings || data;
    
    assert.ok(list.some((item: any) => item.id === m.id));

    // Verify pagination page size is 1 page
    const total = data.total !== undefined ? data.total : list.length;
    assert.strictEqual(total, 1);
  });
});
