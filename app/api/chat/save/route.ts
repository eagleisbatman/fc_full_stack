import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// T032: Save chat messages to database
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
    const { conversationId, userMessage, assistantMessage, model } = body

    let convId = conversationId

    // Create or get conversation
    if (!convId) {
      const conversation = await prisma.conversation.create({
        data: {
          userId: session.user.id,
          title: userMessage.substring(0, 100), // Use first 100 chars as title
          summary: 'Agricultural consultation'
        }
      })
      convId = conversation.id
    }

    // Save user message
    if (userMessage) {
      await prisma.message.create({
        data: {
          conversationId: convId,
          role: 'USER',
          content: userMessage
        }
      })
    }

    // Save assistant message
    if (assistantMessage) {
      await prisma.message.create({
        data: {
          conversationId: convId,
          role: 'ASSISTANT',
          content: assistantMessage,
          model: model || 'unknown'
        }
      })
    }

    // Update conversation's last message timestamp
    await prisma.conversation.update({
      where: { id: convId },
      data: { lastMessageAt: new Date() }
    })

    return NextResponse.json({
      success: true,
      conversationId: convId
    })
  } catch (error) {
    console.error('Error saving chat messages:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Failed to save messages' } },
      { status: 500 }
    )
  }
}