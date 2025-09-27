import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { openai } from '@ai-sdk/openai'

// T034: Voice transcription endpoint using Whisper/GPT-4o
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
        { status: 401 }
      )
    }

    const formData = await request.formData()
    const audioFile = formData.get('audio') as File
    const model = formData.get('model') as string || 'whisper-1'

    if (!audioFile) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Audio file is required' } },
        { status: 400 }
      )
    }

    // Check if OpenAI API key is configured
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: { code: 'CONFIG_ERROR', message: 'OpenAI API key not configured' } },
        { status: 500 }
      )
    }

    // Convert audio file to FormData for OpenAI API
    const openaiFormData = new FormData()
    openaiFormData.append('file', audioFile)
    openaiFormData.append('model', model)
    openaiFormData.append('response_format', 'json')
    openaiFormData.append('language', 'en') // Can be made dynamic based on user settings

    // Call OpenAI Whisper API
    const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`
      },
      body: openaiFormData
    })

    if (!response.ok) {
      const error = await response.text()
      console.error('Transcription error:', error)
      throw new Error('Transcription failed')
    }

    const transcription = await response.json()

    // Return transcribed text
    return NextResponse.json({
      text: transcription.text,
      language: transcription.language || 'en',
      duration: transcription.duration,
      model: model
    })
  } catch (error) {
    console.error('Voice transcription error:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Failed to transcribe audio' } },
      { status: 500 }
    )
  }
}