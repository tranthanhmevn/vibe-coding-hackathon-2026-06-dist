import type { Meeting, Tag, PaginatedMeetings } from './types'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'

export async function fetchMeetings(params?: {
  search?: string
  tag?: string
  page?: number
  limit?: number
}): Promise<PaginatedMeetings> {
  const query = new URLSearchParams()
  if (params?.search) query.append('search', params.search)
  if (params?.tag) query.append('tag', params.tag)
  if (params?.page !== undefined) query.append('page', String(params.page))
  if (params?.limit !== undefined) query.append('limit', String(params.limit))

  const queryString = query.toString()
  const url = `${API_URL}/api/meetings${queryString ? `?${queryString}` : ''}`
  const res = await fetch(url, { cache: 'no-store' })
  if (!res.ok) throw new Error('Failed to fetch meetings')
  return res.json()
}

export async function fetchTags(): Promise<Tag[]> {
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
  tags?: string[]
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
  data: { title: string; body: string; meetingDate: string; tags?: string[] }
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

export function formatDate(isoString: string | null | undefined): string {
  if (!isoString) return 'Invalid Date'
  const date = new Date(isoString)
  if (isNaN(date.getTime())) {
    return 'Invalid Date'
  }
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
