import { describe, it, expect, jest } from '@jest/globals'
import request from 'supertest'

describe('Chat Contract Tests', () => {
  const baseUrl = 'http://localhost:3000'
  const validToken = 'mock-valid-token'

  describe('POST /api/chat', () => {
    it('should process chat message with streaming', async () => {
      const response = await request(baseUrl)
        .post('/api/chat')
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          messages: [
            { role: 'user', content: 'What crops grow well in monsoon?' }
          ],
          modelId: 'gpt-4o-mini',
          stream: true
        })

      expect(response.status).toBe(200)
      expect(response.headers['content-type']).toContain('text/event-stream')
    })

    it('should process chat message without streaming', async () => {
      const response = await request(baseUrl)
        .post('/api/chat')
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          messages: [
            { role: 'user', content: 'What crops grow well in monsoon?' }
          ],
          modelId: 'gpt-4o-mini',
          stream: false
        })

      expect(response.status).toBe(200)
      expect(response.body).toHaveProperty('message')
      expect(response.body).toHaveProperty('conversationId')
      expect(response.body.message.role).toBe('assistant')
    })

    it('should support model switching', async () => {
      const models = ['gpt-4o', 'gpt-4o-mini', 'gemini-2-flash', 'gemini-1.5-pro']

      for (const modelId of models) {
        const response = await request(baseUrl)
          .post('/api/chat')
          .set('Authorization', `Bearer ${validToken}`)
          .send({
            messages: [
              { role: 'user', content: 'Test message' }
            ],
            modelId,
            stream: false
          })

        expect(response.status).toBe(200)
        expect(response.headers['x-model-used']).toBe(modelId)
      }
    })

    it('should handle function calling', async () => {
      const response = await request(baseUrl)
        .post('/api/chat')
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          messages: [
            { role: 'user', content: 'What is the weather in Mumbai?' }
          ],
          modelId: 'gpt-4o',
          functions: [
            {
              name: 'get_weather',
              description: 'Get weather information',
              parameters: {
                type: 'object',
                properties: {
                  location: { type: 'string' }
                }
              }
            }
          ],
          stream: false
        })

      expect(response.status).toBe(200)
      expect(response.body.message).toHaveProperty('functionCall')
      expect(response.body.message.functionCall.name).toBe('get_weather')
    })

    it('should include conversation context', async () => {
      const response = await request(baseUrl)
        .post('/api/chat')
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          messages: [
            { role: 'user', content: 'Tell me about rice cultivation' },
            { role: 'assistant', content: 'Rice cultivation requires...' },
            { role: 'user', content: 'What about wheat?' }
          ],
          modelId: 'gpt-4o-mini',
          conversationId: 'conv-123',
          context: {
            location: {
              country: 'India',
              state: 'Maharashtra'
            },
            language: 'en'
          },
          stream: false
        })

      expect(response.status).toBe(200)
      expect(response.body.conversationId).toBe('conv-123')
    })

    it('should handle image inputs', async () => {
      const response = await request(baseUrl)
        .post('/api/chat')
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          messages: [
            {
              role: 'user',
              content: 'What disease is affecting this plant?',
              images: ['https://example.com/plant.jpg']
            }
          ],
          modelId: 'gpt-4o',
          stream: false
        })

      expect(response.status).toBe(200)
      expect(response.body.message).toBeDefined()
    })

    it('should validate model ID', async () => {
      const response = await request(baseUrl)
        .post('/api/chat')
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          messages: [
            { role: 'user', content: 'Test' }
          ],
          modelId: 'invalid-model',
          stream: false
        })

      expect(response.status).toBe(400)
      expect(response.body.error.code).toBe('INVALID_MODEL')
    })

    it('should enforce rate limits', async () => {
      // Send 101 requests (limit is 100/hour)
      const requests = Array(101).fill(null).map(() =>
        request(baseUrl)
          .post('/api/chat')
          .set('Authorization', `Bearer ${validToken}`)
          .send({
            messages: [{ role: 'user', content: 'Test' }],
            modelId: 'gpt-4o-mini',
            stream: false
          })
      )

      const responses = await Promise.all(requests)
      const rateLimited = responses.filter(r => r.status === 429)

      expect(rateLimited.length).toBeGreaterThan(0)
      expect(rateLimited[0].body.error.code).toBe('RATE_LIMIT_EXCEEDED')
    })

    it('should track token usage', async () => {
      const response = await request(baseUrl)
        .post('/api/chat')
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          messages: [
            { role: 'user', content: 'Count tokens in this message' }
          ],
          modelId: 'gpt-4o-mini',
          stream: false
        })

      expect(response.status).toBe(200)
      expect(response.body.usage).toHaveProperty('promptTokens')
      expect(response.body.usage).toHaveProperty('completionTokens')
      expect(response.body.usage.promptTokens).toBeGreaterThan(0)
    })
  })

  describe('Streaming Response Format', () => {
    it('should return proper SSE format for streaming', async () => {
      const response = await request(baseUrl)
        .post('/api/chat')
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          messages: [
            { role: 'user', content: 'Stream this response' }
          ],
          modelId: 'gpt-4o-mini',
          stream: true
        })
        .buffer(true)

      expect(response.status).toBe(200)
      expect(response.headers['content-type']).toContain('text/event-stream')
      expect(response.headers['cache-control']).toContain('no-cache')

      const text = response.text
      expect(text).toContain('data:')
      expect(text).toContain('event:')
    })
  })
})