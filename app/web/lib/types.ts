export type Tag = {
  id: string
  name: string
  createdAt: string
  updatedAt: string
}

export type Meeting = {
  id: string
  title: string
  body: string
  meetingDate: string
  createdAt: string
  updatedAt: string
  tags?: Tag[]
}

export type PaginatedMeetings = {
  meetings: Meeting[]
  total: number
  page: number
  limit: number
}
