import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// T028: GET /api/conversations - List user's conversations
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100)
    const archived = searchParams.get('archived') === 'true'
    const starred = searchParams.get('starred') === 'true'
    const search = searchParams.get('search') || ''

    const skip = (page - 1) * limit

    const where = {
      userId: session.user.id,
      ...(archived !== undefined && { archived }),
      ...(starred && { starred: true }),
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' } },
          { summary: { contains: search, mode: 'insensitive' } }
        ]
      })
    }

    const [conversations, total] = await Promise.all([
      prisma.conversation.findMany({
        where,
        skip,
        take: limit,
        orderBy: { lastMessageAt: 'desc' },
        include: {
          _count: {
            select: { messages: true }
          }
        }
      }),
      prisma.conversation.count({ where })
    ])

    return NextResponse.json({
      conversations: conversations.map(conv => ({
        id: conv.id,
        title: conv.title,
        summary: conv.summary,
        starred: conv.starred,
        archived: conv.archived,
        messageCount: conv._count.messages,
        lastMessageAt: conv.lastMessageAt,
        createdAt: conv.createdAt,
        updatedAt: conv.updatedAt
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('Error fetching conversations:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch conversations' } },
      { status: 500 }
    )
  }
}

// T028: POST /api/conversations - Create new conversation
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { title, initialMessage } = body

    if (!title || title.length < 1 || title.length > 255) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Title must be between 1 and 255 characters' } },
        { status: 400 }
      )
    }

    const conversation = await prisma.conversation.create({
      data: {
        userId: session.user.id,
        title,
        lastMessageAt: new Date()
      },
      include: {
        _count: {
          select: { messages: true }
        }
      }
    })

    // If initial message provided, create it
    if (initialMessage) {
      await prisma.message.create({
        data: {
          conversationId: conversation.id,
          role: 'USER',
          content: initialMessage
        }
      })
    }

    return NextResponse.json({
      id: conversation.id,
      title: conversation.title,
      summary: conversation.summary,
      starred: conversation.starred,
      archived: conversation.archived,
      messageCount: conversation._count.messages,
      lastMessageAt: conversation.lastMessageAt,
      createdAt: conversation.createdAt
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating conversation:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Failed to create conversation' } },
      { status: 500 }
    )
  }
}