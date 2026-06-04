import { test, describe, before, after } from 'node:test';
import assert from 'node:assert';
import { API_URL, createTestMeeting, deleteTestMeeting } from './test-helper';

// Client-side date formatter mock helper that respects timezone
function clientFormatDate(isoString: string, timeZone: string): string {
  try {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) {
      return 'Invalid Date';
    }
    // Format to YYYY-MM-DD using Intl.DateTimeFormat in target timezone
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    return formatter.format(date);
  } catch (e) {
    return 'Invalid Date';
  }
}

describe('Feature 1: Date Display Bug Fix', () => {
  let createdMeetingIds: string[] = [];

  after(async () => {
    for (const id of createdMeetingIds) {
      await deleteTestMeeting(id).catch(() => {});
    }
  });

  describe('Tier 1: Core Functionality (Happy Path)', () => {
    test('TC-F1-T1-01: Early morning JST meeting shows correct local date in JST', async () => {
      // 2026-06-04 08:00 JST -> 2026-06-03 23:00 UTC
      const isoDate = '2026-06-03T23:00:00.000Z';
      const meeting = await createTestMeeting({
        title: 'Early morning JST sync',
        body: 'Discuss project scaling',
        meetingDate: isoDate
      });
      createdMeetingIds.push(meeting.id);

      assert.strictEqual(meeting.meetingDate, isoDate);
      
      const formattedJST = clientFormatDate(meeting.meetingDate, 'Asia/Tokyo');
      assert.strictEqual(formattedJST, '2026-06-04');
    });

    test('TC-F1-T1-02: Timezone shifts: Early morning JST meeting shows previous day in UTC', async () => {
      const isoDate = '2026-06-03T23:00:00.000Z';
      const formattedUTC = clientFormatDate(isoDate, 'UTC');
      assert.strictEqual(formattedUTC, '2026-06-03');
    });

    test('TC-F1-T1-03: Late evening JST meeting shows today in local list view', async () => {
      // 2026-06-04 23:30 JST -> 2026-06-04 14:30 UTC
      const isoDate = '2026-06-04T14:30:00.000Z';
      const formattedJST = clientFormatDate(isoDate, 'Asia/Tokyo');
      assert.strictEqual(formattedJST, '2026-06-04');
    });

    test('TC-F1-T1-04: Date formatting conforms to user-friendly local date standard YYYY-MM-DD', async () => {
      const isoDate = '2026-06-04T12:00:00.000Z';
      const formatted = clientFormatDate(isoDate, 'Asia/Tokyo');
      assert.match(formatted, /^\d{4}-\d{2}-\d{2}$/);
    });

    test('TC-F1-T1-05: Dynamic timezone conversion simulation', async () => {
      const isoDate = '2026-06-04T05:00:00.000Z';
      const tokyoTime = clientFormatDate(isoDate, 'Asia/Tokyo'); // 14:00 JST -> 2026-06-04
      const newYorkTime = clientFormatDate(isoDate, 'America/New_York'); // 01:00 EST -> 2026-06-04
      const londonTime = clientFormatDate(isoDate, 'Europe/London'); // 06:00 BST -> 2026-06-04
      
      assert.strictEqual(tokyoTime, '2026-06-04');
      assert.strictEqual(newYorkTime, '2026-06-04');
      assert.strictEqual(londonTime, '2026-06-04');
    });
  });

  describe('Tier 2: Boundary & Exception Handling', () => {
    test('TC-F1-T2-01: Boundary exactly at midnight UTC', () => {
      const isoDate = '2026-06-04T00:00:00.000Z';
      const formattedJST = clientFormatDate(isoDate, 'Asia/Tokyo'); // +9h -> 2026-06-04 09:00 -> 2026-06-04
      const formattedEST = clientFormatDate(isoDate, 'America/New_York'); // -4h DST / -5h EST -> 2026-06-03 20:00 -> 2026-06-03
      
      assert.strictEqual(formattedJST, '2026-06-04');
      assert.strictEqual(formattedEST, '2026-06-03');
    });

    test('TC-F1-T2-02: Boundary exactly at 23:59:59 UTC', () => {
      const isoDate = '2026-06-04T23:59:59.000Z';
      const formattedJST = clientFormatDate(isoDate, 'Asia/Tokyo'); // +9h -> 2026-06-05 08:59:59 -> 2026-06-05
      const formattedEST = clientFormatDate(isoDate, 'America/New_York'); // -4h/5h -> 2026-06-04 19:59:59 -> 2026-06-04
      
      assert.strictEqual(formattedJST, '2026-06-05');
      assert.strictEqual(formattedEST, '2026-06-04');
    });

    test('TC-F1-T2-03: DST transition period verification', () => {
      // US Eastern DST starts March 10, 2024. 02:00 skips to 03:00.
      // 2024-03-10T06:59:59Z is 01:59:59 EST (before shift)
      // 2024-03-10T07:00:00Z is 03:00:00 EDT (after shift)
      const beforeDST = '2024-03-10T06:59:59.000Z';
      const afterDST = '2024-03-10T07:00:00.000Z';
      
      assert.strictEqual(clientFormatDate(beforeDST, 'America/New_York'), '2024-03-10');
      assert.strictEqual(clientFormatDate(afterDST, 'America/New_York'), '2024-03-10');
    });

    test('TC-F1-T2-04: Safe fallback for malformed or empty date values', () => {
      assert.strictEqual(clientFormatDate('', 'UTC'), 'Invalid Date');
      assert.strictEqual(clientFormatDate('not-a-date', 'UTC'), 'Invalid Date');
    });

    test('TC-F1-T2-05: Leap day boundary verification (Feb 29, 2024)', () => {
      const leapDayTokyo = '2024-02-29T12:00:00.000Z';
      const leapDayEST = '2024-02-29T02:00:00.000Z';
      
      assert.strictEqual(clientFormatDate(leapDayTokyo, 'Asia/Tokyo'), '2024-02-29');
      assert.strictEqual(clientFormatDate(leapDayEST, 'America/New_York'), '2024-02-28'); // 02:00Z - 5h EST = 21:00 on 28th
      assert.strictEqual(clientFormatDate(leapDayEST, 'Asia/Tokyo'), '2024-02-29');
    });
  });
});
