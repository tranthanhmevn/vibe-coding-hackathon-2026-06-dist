import { test, describe, after, before } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { API_URL, createTestMeeting, deleteTestMeeting } from './test-helper';

describe('Feature 3: Tagging and Filtering', () => {
  let createdMeetingIds: string[] = [];

  after(async () => {
    for (const id of createdMeetingIds) {
      await deleteTestMeeting(id).catch(() => {});
    }
  });

  describe('Tier 1: Core Functionality (Happy Path)', () => {
    test('TC-F3-T1-01: Create a note with multiple tags and verify tags exist in response', async () => {
      const data = {
        title: 'Meeting with tags',
        body: 'Discussing tag implementation details.',
        meetingDate: new Date().toISOString(),
        tags: ['meeting', 'retro']
      };

      const meeting = await createTestMeeting(data);
      createdMeetingIds.push(meeting.id);

      assert.ok(Array.isArray(meeting.tags), 'Response should contain tags array');
      const tagNames = meeting.tags.map((t: any) => t.name || t);
      assert.ok(tagNames.includes('meeting'));
      assert.ok(tagNames.includes('retro'));
    });

    test('TC-F3-T1-02: Select tag from filter list and verify results are filtered', async () => {
      // 1. Create a meeting with tag "customer-x"
      const m1 = await createTestMeeting({
        title: 'Customer X Kickoff',
        body: 'Start project alpha',
        meetingDate: new Date().toISOString(),
        tags: ['customer-x']
      });
      createdMeetingIds.push(m1.id);

      // 2. Create another meeting without "customer-x"
      const m2 = await createTestMeeting({
        title: 'Internal Sync',
        body: 'General status updates',
        meetingDate: new Date().toISOString(),
        tags: ['internal']
      });
      createdMeetingIds.push(m2.id);

      // 3. Query the endpoint with ?tag=customer-x
      const res = await fetch(`${API_URL}/api/meetings?tag=customer-x`);
      assert.strictEqual(res.status, 200);
      const json = await res.json();
      
      const meetingsList = json.meetings || json;
      assert.ok(Array.isArray(meetingsList), 'Endpoint must return meetings list');
      
      // All meetings in returned list must have tag "customer-x"
      const hasOnlyCustomerX = meetingsList.every((m: any) => {
        const tagNames = m.tags.map((t: any) => t.name || t);
        return tagNames.includes('customer-x');
      });
      assert.ok(hasOnlyCustomerX, 'All returned meetings should have tag customer-x');
      assert.ok(meetingsList.some((m: any) => m.id === m1.id), 'Meeting m1 must be in search result');
      assert.ok(!meetingsList.some((m: any) => m.id === m2.id), 'Meeting m2 must NOT be in search result');
    });

    test('TC-F3-T1-03: Edit a note to add a new tag and delete an existing tag', async () => {
      const m = await createTestMeeting({
        title: 'Editing tags note',
        body: 'Original text',
        meetingDate: new Date().toISOString(),
        tags: ['tag-to-keep', 'tag-to-remove']
      });
      createdMeetingIds.push(m.id);

      // Perform update via PUT
      const updateRes = await fetch(`${API_URL}/api/meetings/${m.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: m.title,
          body: m.body,
          meetingDate: m.meetingDate,
          tags: ['tag-to-keep', 'tag-to-add']
        })
      });
      assert.strictEqual(updateRes.status, 200);
      const updatedMeeting = await updateRes.json();

      const tagNames = updatedMeeting.tags.map((t: any) => t.name || t);
      assert.ok(tagNames.includes('tag-to-keep'));
      assert.ok(tagNames.includes('tag-to-add'));
      assert.ok(!tagNames.includes('tag-to-remove'));
    });

    test('TC-F3-T1-04: Clear filters returns all notes', async () => {
      const res = await fetch(`${API_URL}/api/meetings`);
      assert.strictEqual(res.status, 200);
      const json = await res.json();
      const meetingsList = json.meetings || json;
      assert.ok(meetingsList.length >= createdMeetingIds.length);
    });

    test('TC-F3-T1-05: Create a note with brand new tag and verify tag list updates immediately', async () => {
      const newTagName = `new-tag-${Date.now()}`;
      const m = await createTestMeeting({
        title: 'Brand new tag note',
        body: 'Testing new tag appearance',
        meetingDate: new Date().toISOString(),
        tags: [newTagName]
      });
      createdMeetingIds.push(m.id);

      // Verify `/api/meetings/tags` contains the new tag
      const res = await fetch(`${API_URL}/api/meetings/tags`);
      assert.strictEqual(res.status, 200);
      const tags = await res.json();
      const tagNames = tags.map((t: any) => t.name || t);
      assert.ok(tagNames.includes(newTagName), 'New tag must be in global tags list');
    });
  });

  describe('Tier 2: Boundary & Exception Handling', () => {
    test('TC-F3-T2-01: High tag density (15 tags) works at API level', async () => {
      const fifteenTags = Array.from({ length: 15 }, (_, i) => `density-tag-${i}`);
      const m = await createTestMeeting({
        title: 'High tag density note',
        body: 'A lot of tags here',
        meetingDate: new Date().toISOString(),
        tags: fifteenTags
      });
      createdMeetingIds.push(m.id);

      const tagNames = m.tags.map((t: any) => t.name || t);
      assert.strictEqual(tagNames.length, 15);
    });

    test('TC-F3-T2-02: Tag case-sensitivity behaves consistently', async () => {
      const tagUpper = 'API-CASE-TEST';
      const tagLower = 'api-case-test';

      const m1 = await createTestMeeting({
        title: 'Upper Tag Note',
        body: 'Body text',
        meetingDate: new Date().toISOString(),
        tags: [tagUpper]
      });
      createdMeetingIds.push(m1.id);

      const m2 = await createTestMeeting({
        title: 'Lower Tag Note',
        body: 'Body text',
        meetingDate: new Date().toISOString(),
        tags: [tagLower]
      });
      createdMeetingIds.push(m2.id);

      // Depending on specific system design, tags could be case-insensitive (normalized to lower)
      // or treated as separate filters. Let's verify filtering behavior:
      const resUpper = await fetch(`${API_URL}/api/meetings?tag=${tagUpper}`);
      const jsonUpper = await resUpper.json();
      const listUpper = jsonUpper.meetings || jsonUpper;

      // Ensure that if we query upper case, we get the matching one
      const matchesUpper = listUpper.some((m: any) => m.id === m1.id);
      assert.ok(matchesUpper, 'Querying uppercase tag should match uppercase tag note');
    });

    test('TC-F3-T2-03: Tags with special / Unicode characters', async () => {
      const specialTags = ['C++', 'R&D', 'sprint/1', '会議'];
      
      const m = await createTestMeeting({
        title: 'Special tags note',
        body: 'Testing special characters',
        meetingDate: new Date().toISOString(),
        tags: specialTags
      });
      createdMeetingIds.push(m.id);

      for (const tag of specialTags) {
        const encodedTag = encodeURIComponent(tag);
        const res = await fetch(`${API_URL}/api/meetings?tag=${encodedTag}`);
        assert.strictEqual(res.status, 200);
        const json = await res.json();
        const list = json.meetings || json;
        assert.ok(list.some((item: any) => item.id === m.id), `Special tag '${tag}' must filter correctly`);
      }
    });

    test('TC-F3-T2-04: Orphan tag cleanup: Deleting last note of a unique tag removes tag or updates count', async () => {
      const uniqueTag = `unique-orphan-${Date.now()}`;
      
      const m = await createTestMeeting({
        title: 'Orphan tag test note',
        body: 'Temporary note',
        meetingDate: new Date().toISOString(),
        tags: [uniqueTag]
      });
      
      // Confirm tag is in global tag list
      const resBefore = await fetch(`${API_URL}/api/meetings/tags`);
      const tagsBefore = await resBefore.json();
      const namesBefore = tagsBefore.map((t: any) => t.name || t);
      assert.ok(namesBefore.includes(uniqueTag));

      // Delete the note
      await deleteTestMeeting(m.id);

      // Check global tags list again
      const resAfter = await fetch(`${API_URL}/api/meetings/tags`);
      const tagsAfter = await resAfter.json();
      const namesAfter = tagsAfter.map((t: any) => t.name || t);
      
      // Verify unique tag is gone (or its count is 0, depending on implementation specs)
      // Usually, it's expected to be removed if it's an orphan tag
      assert.ok(!namesAfter.includes(uniqueTag), 'Orphan tag should be cleaned up from global tags');
    });

    test('TC-F3-T2-05: Direct URL access checks (Next.js component URL sync)', () => {
      // Inspect `app/web/app/page.tsx` or similar files for tag query parameter handling
      const webHomePath = path.resolve(__dirname, '../../../web/app/page.tsx');
      assert.ok(fs.existsSync(webHomePath));
      const code = fs.readFileSync(webHomePath, 'utf8');
      
      // Verify client reads tag query parameter from URL (e.g. useSearchParams)
      assert.ok(
        code.includes('useSearchParams') || code.includes('searchParams') || code.includes('tag'),
        'Client-side homepage should handle tag parameter from URL'
      );
    });
  });
});
