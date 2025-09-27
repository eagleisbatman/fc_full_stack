import { describe, it, expect, jest } from '@jest/globals'
import request from 'supertest'
import fs from 'fs'
import path from 'path'

describe('Voice Contract Tests', () => {
  const baseUrl = 'http://localhost:3000'
  const validToken = 'mock-valid-token'

  describe('POST /api/voice/transcribe', () => {
    it('should transcribe audio to text', async () => {
      const audioBase64 = 'data:audio/webm;base64,GkXfo59ChoEBQveBAULygQRC84EIQoKEd...' // Mock audio

      const response = await request(baseUrl)
        .post('/api/voice/transcribe')
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          audio: audioBase64,
          format: 'webm'
        })

      expect(response.status).toBe(200)
      expect(response.body).toHaveProperty('text')
      expect(response.body).toHaveProperty('language')
      expect(response.body).toHaveProperty('confidence')
      expect(response.body).toHaveProperty('duration')
      expect(typeof response.body.text).toBe('string')
    })

    it('should detect language automatically', async () => {
      const audioBase64 = 'data:audio/webm;base64,GkXfo59ChoEBQveBAULygQRC84EIQoKEd...'

      const response = await request(baseUrl)
        .post('/api/voice/transcribe')
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          audio: audioBase64,
          format: 'webm',
          language: 'auto'
        })

      expect(response.status).toBe(200)
      expect(response.body.language).toBeDefined()
      expect(['en', 'hi', 'ta', 'te', 'sw', 'es', 'pt']).toContain(response.body.language)
    })

    it('should support specific language hints', async () => {
      const audioBase64 = 'data:audio/webm;base64,GkXfo59ChoEBQveBAULygQRC84EIQoKEd...'

      const response = await request(baseUrl)
        .post('/api/voice/transcribe')
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          audio: audioBase64,
          format: 'webm',
          language: 'hi' // Hindi
        })

      expect(response.status).toBe(200)
      expect(response.body.language).toBe('hi')
    })

    it('should support multiple audio formats', async () => {
      const formats = ['webm', 'wav', 'mp3']

      for (const format of formats) {
        const response = await request(baseUrl)
          .post('/api/voice/transcribe')
          .set('Authorization', `Bearer ${validToken}`)
          .send({
            audio: `data:audio/${format};base64,mockAudioData`,
            format
          })

        expect(response.status).toBe(200)
      }
    })

    it('should return confidence score', async () => {
      const response = await request(baseUrl)
        .post('/api/voice/transcribe')
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          audio: 'data:audio/webm;base64,mockAudioData',
          format: 'webm'
        })

      expect(response.status).toBe(200)
      expect(response.body.confidence).toBeGreaterThanOrEqual(0)
      expect(response.body.confidence).toBeLessThanOrEqual(1)
    })

    it('should store audio in MinIO', async () => {
      const response = await request(baseUrl)
        .post('/api/voice/transcribe')
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          audio: 'data:audio/webm;base64,mockAudioData',
          format: 'webm'
        })

      expect(response.status).toBe(200)
      // Response should include stored audio URL
      expect(response.headers['x-audio-url']).toBeDefined()
      expect(response.headers['x-audio-url']).toContain('minio')
    })

    it('should enforce rate limits', async () => {
      // Send 51 requests (limit is 50/hour)
      const requests = Array(51).fill(null).map(() =>
        request(baseUrl)
          .post('/api/voice/transcribe')
          .set('Authorization', `Bearer ${validToken}`)
          .send({
            audio: 'data:audio/webm;base64,mockAudioData',
            format: 'webm'
          })
      )

      const responses = await Promise.all(requests)
      const rateLimited = responses.filter(r => r.status === 429)

      expect(rateLimited.length).toBeGreaterThan(0)
      expect(rateLimited[0].body.error.code).toBe('RATE_LIMIT_EXCEEDED')
    })

    it('should validate audio size limits', async () => {
      // Create large audio data (>25MB)
      const largeAudioData = 'data:audio/webm;base64,' + 'A'.repeat(26 * 1024 * 1024)

      const response = await request(baseUrl)
        .post('/api/voice/transcribe')
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          audio: largeAudioData,
          format: 'webm'
        })

      expect(response.status).toBe(413)
      expect(response.body.error.code).toBe('PAYLOAD_TOO_LARGE')
    })

    it('should require authentication', async () => {
      const response = await request(baseUrl)
        .post('/api/voice/transcribe')
        .send({
          audio: 'data:audio/webm;base64,mockAudioData',
          format: 'webm'
        })

      expect(response.status).toBe(401)
      expect(response.body.error.code).toBe('UNAUTHORIZED')
    })
  })

  describe('POST /api/voice/synthesize', () => {
    it('should convert text to speech', async () => {
      const response = await request(baseUrl)
        .post('/api/voice/synthesize')
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          text: 'Welcome to FarmerChat. How can I help you today?',
          voice: 'alloy'
        })

      expect(response.status).toBe(200)
      expect(response.body).toHaveProperty('audioUrl')
      expect(response.body).toHaveProperty('duration')
      expect(response.body).toHaveProperty('format')
      expect(response.body.audioUrl).toContain('minio')
    })

    it('should support multiple voices', async () => {
      const voices = ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer']

      for (const voice of voices) {
        const response = await request(baseUrl)
          .post('/api/voice/synthesize')
          .set('Authorization', `Bearer ${validToken}`)
          .send({
            text: 'Test speech synthesis',
            voice
          })

        expect(response.status).toBe(200)
        expect(response.body.audioUrl).toBeDefined()
      }
    })

    it('should support speed control', async () => {
      const response = await request(baseUrl)
        .post('/api/voice/synthesize')
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          text: 'This is a speed test',
          voice: 'alloy',
          speed: 1.5
        })

      expect(response.status).toBe(200)
      expect(response.body.audioUrl).toBeDefined()
    })

    it('should validate speed range', async () => {
      const response = await request(baseUrl)
        .post('/api/voice/synthesize')
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          text: 'Invalid speed test',
          voice: 'alloy',
          speed: 5.0 // Invalid: max is 4.0
        })

      expect(response.status).toBe(400)
      expect(response.body.error.code).toBe('VALIDATION_ERROR')
    })

    it('should support language specification', async () => {
      const response = await request(baseUrl)
        .post('/api/voice/synthesize')
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          text: 'नमस्ते, आप कैसे हैं?', // Hindi text
          voice: 'alloy',
          language: 'hi'
        })

      expect(response.status).toBe(200)
      expect(response.body.audioUrl).toBeDefined()
    })

    it('should store audio files in MinIO', async () => {
      const response = await request(baseUrl)
        .post('/api/voice/synthesize')
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          text: 'Store this audio',
          voice: 'alloy'
        })

      expect(response.status).toBe(200)
      expect(response.body.audioUrl).toContain('/farmerchat/uploads/audio/')
      expect(response.body.format).toBe('mp3')
    })

    it('should handle empty text', async () => {
      const response = await request(baseUrl)
        .post('/api/voice/synthesize')
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          text: '',
          voice: 'alloy'
        })

      expect(response.status).toBe(400)
      expect(response.body.error.code).toBe('VALIDATION_ERROR')
    })

    it('should handle very long text', async () => {
      const longText = 'This is a test. '.repeat(1000) // ~15,000 characters

      const response = await request(baseUrl)
        .post('/api/voice/synthesize')
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          text: longText,
          voice: 'alloy'
        })

      expect(response.status).toBe(200)
      expect(response.body.duration).toBeGreaterThan(60) // Should be a long audio
    })

    it('should require authentication', async () => {
      const response = await request(baseUrl)
        .post('/api/voice/synthesize')
        .send({
          text: 'Test',
          voice: 'alloy'
        })

      expect(response.status).toBe(401)
      expect(response.body.error.code).toBe('UNAUTHORIZED')
    })
  })
})