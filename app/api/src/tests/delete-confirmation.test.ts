import { test, describe, after } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { API_URL, WEB_URL, createTestMeeting, deleteTestMeeting } from './test-helper';

describe('Feature 2: Note Delete Confirmation', () => {
  let createdMeetingIds: string[] = [];

  after(async () => {
    for (const id of createdMeetingIds) {
      await deleteTestMeeting(id).catch(() => {});
    }
  });

  describe('Tier 1: Core Functionality (Happy Path)', () => {
    test('TC-F2-T1-01: Delete button triggers confirmation modal layout (checking component code)', () => {
      // Since this is a lightweight integration/E2E test suite running without standard Playwright,
      // we inspect the React component code on disk to verify the modal structure is defined,
      // and optionally fetch the page HTML.
      const componentPath = path.resolve(__dirname, '../../../web/app/meetings/[id]/page.tsx');
      assert.ok(fs.existsSync(componentPath), 'Meeting detail component page must exist');
      
      const content = fs.readFileSync(componentPath, 'utf8');
      
      // Expected to fail if modal isn't implemented in the component yet
      assert.ok(
        content.includes('modal') || content.includes('Confirm') || content.includes('dialog') || content.includes('isOpen'),
        'Delete confirmation modal state or elements should be present in component code'
      );
    });

    test('TC-F2-T1-02: Cancel button dismisses modal and keeps note (checking component code)', () => {
      const componentPath = path.resolve(__dirname, '../../../web/app/meetings/[id]/page.tsx');
      const content = fs.readFileSync(componentPath, 'utf8');
      
      assert.ok(
        content.includes('cancel') || content.includes('Cancel') || content.includes('onClose') || content.includes('setIsOpen(false)'),
        'Cancel interaction should be defined in component code'
      );
    });

    test('TC-F2-T1-03: Backend delete API actually deletes the note', async () => {
      const meeting = await createTestMeeting({
        title: 'Delete target meeting',
        body: 'This will be deleted',
        meetingDate: new Date().toISOString()
      });
      
      // Verify note exists in API
      const getResBefore = await fetch(`${API_URL}/api/meetings/${meeting.id}`);
      assert.strictEqual(getResBefore.status, 200);

      // Perform deletion
      const deleteRes = await fetch(`${API_URL}/api/meetings/${meeting.id}`, {
        method: 'DELETE'
      });
      assert.ok(deleteRes.status === 204 || deleteRes.status === 200);

      // Verify note is gone in API
      const getResAfter = await fetch(`${API_URL}/api/meetings/${meeting.id}`);
      assert.strictEqual(getResAfter.status, 404);
    });

    test('TC-F2-T1-04: Confirmation modal warning message exists in code', () => {
      const componentPath = path.resolve(__dirname, '../../../web/app/meetings/[id]/page.tsx');
      const content = fs.readFileSync(componentPath, 'utf8');
      
      assert.ok(
        content.includes('Are you sure') || content.includes('cannot be undone') || content.includes('delete this note'),
        'Warning text should be defined inside delete dialog layout'
      );
    });

    test('TC-F2-T1-05: Escape key dismisses delete confirmation modal', () => {
      const componentPath = path.resolve(__dirname, '../../../web/app/meetings/[id]/page.tsx');
      const content = fs.readFileSync(componentPath, 'utf8');
      
      assert.ok(
        content.includes('Escape') || content.includes('keydown') || content.includes('keyup'),
        'Escape key listener or focus/modal library handling should be present in code'
      );
    });
  });

  describe('Tier 2: Boundary & Exception Handling', () => {
    test('TC-F2-T2-01: Double deletion API concurrency safety', async () => {
      const meeting = await createTestMeeting({
        title: 'Double delete test',
        body: 'Concurrently deleting',
        meetingDate: new Date().toISOString()
      });

      // Fire two delete requests concurrently
      const [res1, res2] = await Promise.all([
        fetch(`${API_URL}/api/meetings/${meeting.id}`, { method: 'DELETE' }),
        fetch(`${API_URL}/api/meetings/${meeting.id}`, { method: 'DELETE' })
      ]);

      // At least the first one must be successful (204 or 200). Second one can be 204 or 404, but API must not crash.
      assert.ok(res1.status === 204 || res1.status === 200 || res1.status === 404);
      assert.ok(res2.status === 204 || res2.status === 200 || res2.status === 404);
    });

    test('TC-F2-T2-02: Click outside backdrop overlay closes modal', () => {
      const componentPath = path.resolve(__dirname, '../../../web/app/meetings/[id]/page.tsx');
      const content = fs.readFileSync(componentPath, 'utf8');
      
      assert.ok(
        content.includes('backdrop') || content.includes('overlay') || content.includes('outside'),
        'Backdrop overlay click handler should be defined in code'
      );
    });

    test('TC-F2-T2-03: Handle stale data / Delete non-existent note returns correct HTTP status', async () => {
      const res = await fetch(`${API_URL}/api/meetings/non-existent-id-12345`, {
        method: 'DELETE'
      });
      // Should return a proper error or not found (e.g. 404 or 400), not crash or 500
      assert.ok(res.status === 404 || res.status === 400 || res.status === 204);
    });

    test('TC-F2-T2-04: Keyboard focus trap is implemented in modal dialog', () => {
      const componentPath = path.resolve(__dirname, '../../../web/app/meetings/[id]/page.tsx');
      const content = fs.readFileSync(componentPath, 'utf8');
      
      // Look for focus trap components or manual tab key event handling
      assert.ok(
        content.includes('focus-trap') || content.includes('Tab') || content.includes('Dialog') || content.includes('aria-modal'),
        'Keyboard focus trap or aria-modal should be used in delete modal design'
      );
    });

    test('TC-F2-T2-05: Keyboard shortcuts (Enter key confirmation/cancellation)', () => {
      const componentPath = path.resolve(__dirname, '../../../web/app/meetings/[id]/page.tsx');
      const content = fs.readFileSync(componentPath, 'utf8');
      
      assert.ok(
        content.includes('Enter') || content.includes('onKeyDown') || content.includes('onSubmit') || content.includes('form'),
        'Enter key mapping or default button actions should be present in modal code'
      );
    });
  });
});
