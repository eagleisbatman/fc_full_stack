import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { google } from '@ai-sdk/google'
import { generateObject } from 'ai'
import { z } from 'zod'

// T035: Plant health analysis schema
const plantAnalysisSchema = z.object({
  plantHealth: z.enum(['healthy', 'diseased', 'pest_affected', 'nutrient_deficient', 'unknown']),
  confidence: z.number().min(0).max(100),
  issues: z.array(z.object({
    type: z.enum(['disease', 'pest', 'nutrient_deficiency', 'environmental_stress']),
    name: z.string(),
    severity: z.enum(['mild', 'moderate', 'severe']),
    description: z.string()
  })),
  recommendations: z.array(z.object({
    action: z.string(),
    priority: z.enum(['high', 'medium', 'low']),
    organic: z.boolean()
  })),
  affectedParts: z.array(z.string()),
  cropType: z.string().optional()
})

// T035: Image analysis using Gemini for plant disease/pest diagnosis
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
    const image = formData.get('image') as File
    const modelId = formData.get('model') as string

    if (!image) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Image file is required' } },
        { status: 400 }
      )
    }

    // Check if it's a Gemini model (required for image analysis)
    if (!modelId || !modelId.includes('gemini')) {
      return NextResponse.json(
        {
          error: {
            code: 'MODEL_ERROR',
            message: 'Image analysis is only available with Google Gemini models. Please select a Gemini model to use this feature.'
          }
        },
        { status: 400 }
      )
    }

    // Check for Google API key
    if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
      return NextResponse.json(
        { error: { code: 'CONFIG_ERROR', message: 'Google Gemini API key not configured' } },
        { status: 500 }
      )
    }

    // Convert image to base64
    const bytes = await image.arrayBuffer()
    const buffer = Buffer.from(bytes)
    const base64Image = buffer.toString('base64')
    const mimeType = image.type

    // Prepare the prompt for agricultural analysis
    const agriculturalPrompt = `Analyze this image for agricultural purposes. Focus on:
    1. Plant health assessment (disease, pests, nutrient deficiencies)
    2. Identify the crop or plant type if visible
    3. Identify any diseases, pests, or health issues
    4. Provide severity assessment
    5. Give specific, actionable recommendations
    6. Prioritize organic and sustainable solutions

    IMPORTANT: This analysis is ONLY for plant health, crop diseases, and pest identification.
    Do NOT analyze images of livestock, animals, or non-agricultural subjects.
    If the image doesn't contain plants or crops, return plantHealth as "unknown".`

    try {
      // Use Gemini model for image analysis
      const model = google('gemini-1.5-flash')

      const result = await generateObject({
        model,
        schema: plantAnalysisSchema,
        prompt: agriculturalPrompt,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: agriculturalPrompt
              },
              {
                type: 'image',
                image: `data:${mimeType};base64,${base64Image}`
              }
            ]
          }
        ]
      })

      const analysis = result.object

      // Reject non-plant images
      if (analysis.plantHealth === 'unknown' && (!analysis.cropType || analysis.cropType === '')) {
        return NextResponse.json(
          {
            error: {
              code: 'INVALID_IMAGE',
              message: 'This feature is for plant disease and pest diagnosis only. Please upload an image of crops or plants.'
            }
          },
          { status: 400 }
        )
      }

      return NextResponse.json({
        success: true,
        analysis,
        model: modelId,
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      console.error('Gemini analysis error:', error)
      throw error
    }
  } catch (error) {
    console.error('Image analysis error:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Failed to analyze image' } },
      { status: 500 }
    )
  }
}