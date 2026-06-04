import type { Meeting } from './types'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'

export async function fetchMeetings(search?: string, tag?: string): Promise<Meeting[]> {
  const params = new URLSearchParams()
  if (search) {
    params.append('search', search)
  }
  if (tag) {
    params.append('tag', tag)
  }
  const queryString = params.toString()
  const url = `${API_URL}/api/meetings${queryString ? `?${queryString}` : ''}`
  const res = await fetch(url, { cache: 'no-store' })
  if (!res.ok) throw new Error('Failed to fetch meetings')
  return res.json()
}

export async function fetchTags(): Promise<string[]> {
  const res = await fetch(`${API_URL}/api/meetings/tags`, { cache: 'no-store' })
  if (!res.ok) throw new Error('Failed to fetch tags')
  return res.json()
}

export async function fetchMeeting(id: string): Promise<Meeting> {
  const res = await fetch(`${API_URL}/api/meetings/${id}`, { cache: 'no-store' })
  if (!res.ok) throw new Error('Failed to fetch meeting')
  return res.json()
}

export async function createMeeting(data: {
  title: string
  body: string
  meetingDate: string
  tags: string[]
}): Promise<Meeting> {
  const res = await fetch(`${API_URL}/api/meetings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!res.ok) throw new Error('Failed to create meeting')
  return res.json()
}

export async function updateMeeting(
  id: string,
  data: { title: string; body: string; meetingDate: string; tags: string[] }
): Promise<Meeting> {
  const res = await fetch(`${API_URL}/api/meetings/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!res.ok) throw new Error('Failed to update meeting')
  return res.json()
}

export async function deleteMeeting(id: string): Promise<void> {
  const res = await fetch(`${API_URL}/api/meetings/${id}`, {
    method: 'DELETE',
  })
  if (!res.ok) throw new Error('Failed to delete meeting')
}

export function formatDate(isoString: string): string {
  const date = new Date(isoString)
  const yyyy = date.getFullYear()
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  return isNaN(date.getTime()) ? "" : yyyy + "-" + mm + "-" + dd
}

export function convertToMarkdown(meeting: {
  title: string
  body: string
  meetingDate: string
  tags?: string[]
}): string {
  const dateStr = formatDate(meeting.meetingDate)
  let markdown = ''
  
  // Frontmatter
  markdown += '---\n'
  markdown += `title: ${JSON.stringify(meeting.title)}\n`
  markdown += `date: ${dateStr}\n`
  if (meeting.tags && meeting.tags.length > 0) {
    markdown += `tags:\n`
    meeting.tags.forEach((tag) => {
      markdown += `  - ${tag}\n`
    })
  }
  markdown += '---\n\n'
  
  // Body Content
  markdown += `# ${meeting.title}\n\n`
  markdown += `- **Date:** ${dateStr}\n`
  if (meeting.tags && meeting.tags.length > 0) {
    markdown += `- **Tags:** ${meeting.tags.map((t) => `#${t}`).join(' ')}\n`
  }
  markdown += '\n'
  markdown += meeting.body.trim() + '\n'
  
  return markdown
}
