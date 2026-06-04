import { prisma } from '../lib/db';

export const API_URL = process.env.API_URL || 'http://localhost:4000';
export const WEB_URL = process.env.WEB_URL || 'http://localhost:3000';

export async function clearDatabase() {
  // Clean up meetings and associated tags
  // Since tag models might not be created yet, we handle errors gracefully
  try {
    // Delete all meetings
    await prisma.meeting.deleteMany({});
  } catch (err) {
    console.error('Error clearing meetings:', err);
  }
  
  try {
    // If Tag model is created, delete tags
    if ((prisma as any).tag) {
      await (prisma as any).tag.deleteMany({});
    }
  } catch (err) {
    // Ignore if tag model does not exist yet
  }
}

export async function createTestMeeting(data: {
  title: string;
  body: string;
  meetingDate: string;
  tags?: string[];
}) {
  const res = await fetch(`${API_URL}/api/meetings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  
  if (!res.ok) {
    throw new Error(`Failed to create meeting: ${res.statusText}`);
  }
  
  return res.json();
}

export async function deleteTestMeeting(id: string) {
  const res = await fetch(`${API_URL}/api/meetings/${id}`, {
    method: 'DELETE',
  });
  
  // Accept both 204 No Content and 404 (if already deleted)
  if (!res.ok && res.status !== 404) {
    throw new Error(`Failed to delete meeting: ${res.statusText}`);
  }
}

export function formatDateUTC(date: Date): string {
  return date.toISOString().slice(0, 10);
}
