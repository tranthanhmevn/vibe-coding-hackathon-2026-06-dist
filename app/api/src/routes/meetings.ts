import { Router } from 'express'
import { prisma } from '../lib/db'

const router = Router()

function highlightAndTruncate(body: string, keyword: string): string {
  const trimmed = keyword.trim();
  if (!trimmed) return body;

  const lowerBody = body.toLowerCase();
  const lowerKeyword = trimmed.toLowerCase();
  const index = lowerBody.indexOf(lowerKeyword);

  if (index === -1) {
    return body;
  }

  const start = Math.max(0, index - 100);
  const end = Math.min(body.length, index + trimmed.length + 100);
  let snippet = body.slice(start, end);

  if (start > 0) snippet = '...' + snippet;
  if (end < body.length) snippet = snippet + '...';

  const escapedKeyword = trimmed.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
  const regex = new RegExp(escapedKeyword, 'gi');
  return snippet.replace(regex, (match) => `<mark>${match}</mark>`);
}


// GET /api/meetings (with search, tag, page, limit)
router.get('/', async (req, res) => {
  try {
    const { search, tag, page, limit } = req.query

    const pageNum = Math.max(1, parseInt(page as string) || 1)
    const limitNum = Math.max(1, parseInt(limit as string) || 5)
    const skip = (pageNum - 1) * limitNum

    const where: any = {}

    const trimmedSearch = typeof search === 'string' ? search.trim() : '';
    if (trimmedSearch) {
      where.body = {
        contains: trimmedSearch,
        mode: 'insensitive',
      }
    }

    if (tag && typeof tag === 'string') {
      where.tags = {
        some: {
          name: tag,
        },
      }
    }

    const [meetings, total] = await Promise.all([
      prisma.meeting.findMany({
        where,
        orderBy: { meetingDate: 'desc' },
        skip,
        take: limitNum,
        include: {
          tags: true,
        },
      }),
      prisma.meeting.count({ where }),
    ])

    const processedMeetings = meetings.map((meeting) => {
      if (trimmedSearch) {
        return {
          ...meeting,
          body: highlightAndTruncate(meeting.body, trimmedSearch),
        }
      }
      return meeting
    })

    res.json({
      meetings: processedMeetings,
      total,
      page: pageNum,
      limit: limitNum,
    })
  } catch (error) {
    console.error('Error fetching meetings:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// GET /api/meetings/tags (MUST be defined before GET /:id)
router.get('/tags', async (_req, res) => {
  try {
    const tags = await prisma.tag.findMany({
      orderBy: { name: 'asc' },
    })
    res.json(tags)
  } catch (error) {
    console.error('Error fetching tags:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// GET /api/meetings/:id
router.get('/:id', async (req, res) => {
  try {
    const meeting = await prisma.meeting.findUnique({
      where: { id: req.params.id },
      include: {
        tags: true,
      },
    })
    if (!meeting) {
      return res.status(404).json({ error: 'Not found' })
    }
    res.json(meeting)
  } catch (error) {
    console.error('Error fetching meeting:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// POST /api/meetings
router.post('/', async (req, res) => {
  const { title, body, meetingDate, tags } = req.body

  if (!title || typeof title !== 'string') {
    return res.status(400).json({ error: 'title is required and must be a string' })
  }
  if (!body || typeof body !== 'string') {
    return res.status(400).json({ error: 'body is required and must be a string' })
  }
  if (!meetingDate) {
    return res.status(400).json({ error: 'meetingDate is required' })
  }
  const date = new Date(meetingDate)
  if (isNaN(date.getTime())) {
    return res.status(400).json({ error: 'invalid meetingDate format' })
  }

  if (tags !== undefined && (!Array.isArray(tags) || !tags.every((t) => typeof t === 'string'))) {
    return res.status(400).json({ error: 'tags must be an array of strings' })
  }

  try {
    const meeting = await prisma.meeting.create({
      data: {
        title,
        body,
        meetingDate: date,
        tags: tags
          ? {
              connectOrCreate: tags.map((name: string) => ({
                where: { name },
                create: { name },
              })),
            }
          : undefined,
      },
      include: {
        tags: true,
      },
    })
    res.status(201).json(meeting)
  } catch (error) {
    console.error('Error creating meeting:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// PUT /api/meetings/:id
router.put('/:id', async (req, res) => {
  const { title, body, meetingDate, tags } = req.body

  if (title !== undefined && typeof title !== 'string') {
    return res.status(400).json({ error: 'title must be a string' })
  }
  if (body !== undefined && typeof body !== 'string') {
    return res.status(400).json({ error: 'body must be a string' })
  }
  if (meetingDate !== undefined) {
    const date = new Date(meetingDate)
    if (isNaN(date.getTime())) {
      return res.status(400).json({ error: 'invalid meetingDate format' })
    }
  }
  if (tags !== undefined && (!Array.isArray(tags) || !tags.every((t) => typeof t === 'string'))) {
    return res.status(400).json({ error: 'tags must be an array of strings' })
  }

  try {
    // 1. Ensure all requested tags exist in the DB first
    if (tags && tags.length > 0) {
      for (const name of tags) {
        await prisma.tag.upsert({
          where: { name },
          update: {},
          create: { name },
        })
      }
    }

    // 2. Perform the update and set connections (which replaces all old relations)
    const meeting = await prisma.meeting.update({
      where: { id: req.params.id },
      data: {
        title,
        body,
        meetingDate: meetingDate ? new Date(meetingDate) : undefined,
        tags: tags
          ? {
              set: tags.map((name: string) => ({ name })),
            }
          : undefined,
      },
      include: {
        tags: true,
      },
    })

    // Clean up orphan tags
    await prisma.tag.deleteMany({
      where: {
        meetings: {
          none: {},
        },
      },
    })

    res.json(meeting)
  } catch (error: any) {
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'Meeting not found' })
    }
    console.error('Error updating meeting:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// DELETE /api/meetings/:id
router.delete('/:id', async (req, res) => {
  try {
    await prisma.meeting.delete({
      where: { id: req.params.id },
    })

    // Clean up orphan tags
    await prisma.tag.deleteMany({
      where: {
        meetings: {
          none: {},
        },
      },
    })

    res.status(204).end()
  } catch (error: any) {
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'Meeting not found' })
    }
    console.error('Error deleting meeting:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

export default router
