import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// T029: GET /api/conversations/:id/messages - List messages in conversation
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
        { status: 401 }
      )
    }

    // Verify conversation ownership
    const conversation = await prisma.conversation.findFirst({
      where: {
        id: params.id,
        userId: session.user.id
      }
    })

    if (!conversation) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Conversation not found' } },
        { status: 404 }
      )
    }

    const { searchParams } = new URL(request.url)
    const limit = Math.min(parseInt(searchParams.get('limit') || '50'), 100)
    const before = searchParams.get('before') // For pagination

    const messages = await prisma.message.findMany({
      where: {
        conversationId: params.id,
        ...(before && { createdAt: { lt: new Date(before) } })
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: {
        images: true
      }
    })

    // Reverse to get chronological order
    messages.reverse()

    return NextResponse.json({
      messages: messages.map(msg => ({
        id: msg.id,
        role: msg.role,
        content: msg.content,
        model: msg.model,
        tokens: msg.tokens,
        audioUrl: msg.audioUrl,
        transcription: msg.transcription,
        language: msg.language,
        images: msg.images,
        createdAt: msg.createdAt
      })),
      conversationId: params.id
    })
  } catch (error) {
    console.error('Error fetching messages:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch messages' } },
      { status: 500 }
    )
  }
}

// T029: POST /api/conversations/:id/messages - Add message to conversation
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
        { status: 401 }
      )
    }

    // Verify conversation ownership
    const conversation = await prisma.conversation.findFirst({
      where: {
        id: params.id,
        userId: session.user.id
      }
    })

    if (!conversation) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Conversation not found' } },
        { status: 404 }
      )
    }

    const body = await request.json()
    const { content, role = 'USER', audioUrl, transcription, language, imageIds } = body

    if (!content || content.length < 1) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Message content is required' } },
        { status: 400 }
      )
    }

    if (!['USER', 'ASSISTANT', 'SYSTEM'].includes(role)) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid role' } },
        { status: 400 }
      )
    }

    const message = await prisma.message.create({
      data: {
        conversationId: params.id,
        role,
        content,
        audioUrl,
        transcription,
        language,
        ...(imageIds && {
          images: {
            create: imageIds.map((uploadId: string) => ({
              uploadId
            }))
          }
        })
      },
      include: {
        images: true
      }
    })

    // Update conversation's lastMessageAt
    await prisma.conversation.update({
      where: { id: params.id },
      data: { lastMessageAt: new Date() }
    })

    return NextResponse.json({
      id: message.id,
      conversationId: message.conversationId,
      role: message.role,
      content: message.content,
      audioUrl: message.audioUrl,
      transcription: message.transcription,
      language: message.language,
      images: message.images,
      createdAt: message.createdAt
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating message:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Failed to create message' } },
      { status: 500 }
    )
  }
}

// T029: DELETE /api/conversations/:id/messages/:messageId - Delete message
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const messageId = searchParams.get('messageId')

    if (!messageId) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Message ID is required' } },
        { status: 400 }
      )
    }

    // Verify message ownership through conversation
    const message = await prisma.message.findFirst({
      where: {
        id: messageId,
        conversationId: params.id,
        conversation: {
          userId: session.user.id
        }
      }
    })

    if (!message) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Message not found' } },
        { status: 404 }
      )
    }

    await prisma.message.delete({
      where: { id: messageId }
    })

    return NextResponse.json(
      { success: true, message: 'Message deleted successfully' },
      { status: 200 }
    )
  } catch (error) {
    console.error('Error deleting message:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Failed to delete message' } },
      { status: 500 }
    )
  }
}