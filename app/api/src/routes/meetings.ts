import { Router } from 'express'
import { prisma } from '../lib/db'

const router = Router()

router.get('/tags', async (req, res) => {
  try {
    const meetings = await prisma.meeting.findMany({
      select: { tags: true }
    })
    const tagsSet = new Set<string>()
    meetings.forEach(m => {
      if (m.tags && Array.isArray(m.tags)) {
        m.tags.forEach(t => {
          if (t && typeof t === 'string') {
            tagsSet.add(t.trim())
          }
        })
      }
    })
    res.json(Array.from(tagsSet).sort())
  } catch (err: any) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/', async (req, res) => {
  const { search, tag } = req.query

  const conditions: any[] = []

  if (typeof search === 'string' && search.trim() !== '') {
    const searchTerm = search.trim()
    conditions.push({
      OR: [
        { title: { contains: searchTerm, mode: 'insensitive' } },
        { body: { contains: searchTerm, mode: 'insensitive' } },
      ],
    })
  }

  if (typeof tag === 'string' && tag.trim() !== '') {
    conditions.push({
      tags: { has: tag.trim() }
    })
  }

  const whereClause = conditions.length > 0 ? { AND: conditions } : {}

  try {
    const meetings = await prisma.meeting.findMany({
      where: whereClause,
      orderBy: { meetingDate: 'desc' },
    })
    res.json(meetings)
  } catch (err: any) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/:id', async (req, res) => {
  try {
    const meeting = await prisma.meeting.findUnique({
      where: { id: req.params.id },
    })
    if (!meeting) {
      return res.status(404).json({ error: 'Not found' })
    }
    res.json(meeting)
  } catch (err: any) {
    res.status(500).json({ error: err.message })
  }
})

router.post('/', async (req, res) => {
  const { title, body, meetingDate, tags } = req.body
  
  let cleanedTags: string[] = []
  if (Array.isArray(tags)) {
    cleanedTags = tags
      .map(t => typeof t === 'string' ? t.trim() : '')
      .filter(t => t.length > 0)
  }

  try {
    const meeting = await prisma.meeting.create({
      data: {
        title,
        body,
        meetingDate: new Date(meetingDate),
        tags: cleanedTags,
      },
    })
    res.status(201).json(meeting)
  } catch (err: any) {
    res.status(400).json({ error: err.message })
  }
})

router.put('/:id', async (req, res) => {
  const { title, body, meetingDate, tags } = req.body

  let cleanedTags: string[] | undefined = undefined
  if (Array.isArray(tags)) {
    cleanedTags = tags
      .map(t => typeof t === 'string' ? t.trim() : '')
      .filter(t => t.length > 0)
  }

  try {
    const meeting = await prisma.meeting.update({
      where: { id: req.params.id },
      data: {
        title,
        body,
        meetingDate: meetingDate ? new Date(meetingDate) : undefined,
        tags: cleanedTags,
      },
    })
    res.json(meeting)
  } catch (err: any) {
    res.status(400).json({ error: err.message })
  }
})

router.delete('/:id', async (req, res) => {
  await prisma.meeting.delete({
    where: { id: req.params.id },
  })
  res.status(204).end()
})

export default router
