import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// T030: GET /api/uploads/:id - Get upload details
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

    const upload = await prisma.upload.findFirst({
      where: {
        id: params.id,
        userId: session.user.id
      }
    })

    if (!upload) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Upload not found' } },
        { status: 404 }
      )
    }

    return NextResponse.json({
      id: upload.id,
      filename: upload.filename,
      mimeType: upload.mimeType,
      size: upload.size,
      url: upload.url,
      bucket: upload.bucket,
      key: upload.key,
      metadata: upload.metadata,
      createdAt: upload.createdAt
    })
  } catch (error) {
    console.error('Error fetching upload:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch upload' } },
      { status: 500 }
    )
  }
}

// T030: DELETE /api/uploads/:id - Delete upload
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

    // Verify ownership
    const upload = await prisma.upload.findFirst({
      where: {
        id: params.id,
        userId: session.user.id
      }
    })

    if (!upload) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Upload not found' } },
        { status: 404 }
      )
    }

    // TODO: Delete file from MinIO
    // For now, just delete the database record
    await prisma.upload.delete({
      where: { id: params.id }
    })

    return NextResponse.json(
      { success: true, message: 'Upload deleted successfully' },
      { status: 200 }
    )
  } catch (error) {
    console.error('Error deleting upload:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Failed to delete upload' } },
      { status: 500 }
    )
  }
}