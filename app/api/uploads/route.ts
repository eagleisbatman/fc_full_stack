import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// T030: GET /api/uploads - List user uploads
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
    const limit = Math.min(parseInt(searchParams.get('limit') || '50'), 100)
    const offset = parseInt(searchParams.get('offset') || '0')
    const mimeType = searchParams.get('mimeType') // Filter by mime type

    const where = {
      userId: session.user.id,
      ...(mimeType && { mimeType: { startsWith: mimeType } })
    }

    const [uploads, total] = await Promise.all([
      prisma.upload.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset
      }),
      prisma.upload.count({ where })
    ])

    return NextResponse.json({
      uploads: uploads.map(upload => ({
        id: upload.id,
        filename: upload.filename,
        mimeType: upload.mimeType,
        size: upload.size,
        url: upload.url,
        metadata: upload.metadata,
        createdAt: upload.createdAt
      })),
      total,
      limit,
      offset
    })
  } catch (error) {
    console.error('Error fetching uploads:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch uploads' } },
      { status: 500 }
    )
  }
}

// T030: POST /api/uploads - Create upload (get presigned URL)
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
    const { filename, mimeType, size } = body

    // Validate input
    if (!filename || !mimeType || !size) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'filename, mimeType, and size are required' } },
        { status: 400 }
      )
    }

    // Size limit: 50MB for images, 100MB for other files
    const maxSize = mimeType.startsWith('image/') ? 50 * 1024 * 1024 : 100 * 1024 * 1024
    if (size > maxSize) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: `File size exceeds limit of ${maxSize / 1024 / 1024}MB` } },
        { status: 400 }
      )
    }

    // For now, we'll create a placeholder URL since MinIO isn't set up yet
    // TODO: Integrate with MinIO for actual file upload
    const bucket = 'uploads'
    const key = `${session.user.id}/${Date.now()}-${filename}`
    const url = `http://localhost:9000/${bucket}/${key}` // MinIO URL placeholder

    // Create upload record
    const upload = await prisma.upload.create({
      data: {
        userId: session.user.id,
        filename,
        mimeType,
        size,
        bucket,
        key,
        url,
        metadata: {}
      }
    })

    return NextResponse.json({
      id: upload.id,
      uploadUrl: url, // In production, this would be a presigned URL
      url: upload.url,
      expiresIn: 3600 // 1 hour expiry for presigned URL
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating upload:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Failed to create upload' } },
      { status: 500 }
    )
  }
}