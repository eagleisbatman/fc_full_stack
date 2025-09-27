import { describe, it, expect, jest } from '@jest/globals'
import request from 'supertest'

describe('Conversation Contract Tests', () => {
  const baseUrl = 'http://localhost:3000'
  const validToken = 'mock-valid-token'

  describe('GET /api/conversations', () => {
    it('should list user conversations', async () => {
      const response = await request(baseUrl)
        .get('/api/conversations')
        .set('Authorization', `Bearer ${validToken}`)

      expect(response.status).toBe(200)
      expect(response.body).toHaveProperty('conversations')
      expect(response.body).toHaveProperty('pagination')
      expect(Array.isArray(response.body.conversations)).toBe(true)
    })

    it('should support pagination', async () => {
      const response = await request(baseUrl)
        .get('/api/conversations')
        .set('Authorization', `Bearer ${validToken}`)
        .query({
          page: 2,
          limit: 10
        })

      expect(response.status).toBe(200)
      expect(response.body.pagination).toHaveProperty('total')
      expect(response.body.pagination).toHaveProperty('page')
      expect(response.body.pagination).toHaveProperty('pages')
      expect(response.body.pagination.page).toBe(2)
    })

    it('should filter starred conversations', async () => {
      const response = await request(baseUrl)
        .get('/api/conversations')
        .set('Authorization', `Bearer ${validToken}`)
        .query({
          starred: true
        })

      expect(response.status).toBe(200)
      const conversations = response.body.conversations
      conversations.forEach(conv => {
        expect(conv.starred).toBe(true)
      })
    })

    it('should filter archived conversations', async () => {
      const response = await request(baseUrl)
        .get('/api/conversations')
        .set('Authorization', `Bearer ${validToken}`)
        .query({
          archived: true
        })

      expect(response.status).toBe(200)
      const conversations = response.body.conversations
      conversations.forEach(conv => {
        expect(conv.archived).toBe(true)
      })
    })

    it('should search conversations', async () => {
      const searchTerm = 'wheat cultivation'
      const response = await request(baseUrl)
        .get('/api/conversations')
        .set('Authorization', `Bearer ${validToken}`)
        .query({
          search: searchTerm
        })

      expect(response.status).toBe(200)
      const conversations = response.body.conversations
      conversations.forEach(conv => {
        const matches =
          conv.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          conv.lastMessage?.toLowerCase().includes(searchTerm.toLowerCase())
        expect(matches).toBe(true)
      })
    })

    it('should sort by recent activity', async () => {
      const response = await request(baseUrl)
        .get('/api/conversations')
        .set('Authorization', `Bearer ${validToken}`)
        .query({
          sortBy: 'recent'
        })

      expect(response.status).toBe(200)
      const conversations = response.body.conversations

      for (let i = 1; i < conversations.length; i++) {
        const prev = new Date(conversations[i - 1].lastMessageAt).getTime()
        const curr = new Date(conversations[i].lastMessageAt).getTime()
        expect(prev).toBeGreaterThanOrEqual(curr)
      }
    })

    it('should sort alphabetically', async () => {
      const response = await request(baseUrl)
        .get('/api/conversations')
        .set('Authorization', `Bearer ${validToken}`)
        .query({
          sortBy: 'alphabetical'
        })

      expect(response.status).toBe(200)
      const conversations = response.body.conversations

      for (let i = 1; i < conversations.length; i++) {
        expect(conversations[i - 1].title.localeCompare(conversations[i].title)).toBeLessThanOrEqual(0)
      }
    })

    it('should require authentication', async () => {
      const response = await request(baseUrl)
        .get('/api/conversations')

      expect(response.status).toBe(401)
      expect(response.body.error.code).toBe('UNAUTHORIZED')
    })
  })

  describe('GET /api/conversations/:id', () => {
    const conversationId = 'conv-123'

    it('should get conversation details', async () => {
      const response = await request(baseUrl)
        .get(`/api/conversations/${conversationId}`)
        .set('Authorization', `Bearer ${validToken}`)

      expect(response.status).toBe(200)
      expect(response.body).toHaveProperty('conversation')
      expect(response.body).toHaveProperty('messages')
      expect(response.body).toHaveProperty('metadata')
      expect(response.body.conversation.id).toBe(conversationId)
    })

    it('should include all messages', async () => {
      const response = await request(baseUrl)
        .get(`/api/conversations/${conversationId}`)
        .set('Authorization', `Bearer ${validToken}`)

      expect(response.status).toBe(200)
      expect(Array.isArray(response.body.messages)).toBe(true)

      response.body.messages.forEach(message => {
        expect(message).toHaveProperty('id')
        expect(message).toHaveProperty('role')
        expect(message).toHaveProperty('content')
        expect(message).toHaveProperty('createdAt')
      })
    })

    it('should include metadata', async () => {
      const response = await request(baseUrl)
        .get(`/api/conversations/${conversationId}`)
        .set('Authorization', `Bearer ${validToken}`)

      expect(response.status).toBe(200)
      const metadata = response.body.metadata
      expect(metadata).toHaveProperty('totalTokens')
      expect(metadata).toHaveProperty('models')
      expect(metadata).toHaveProperty('languages')
      expect(Array.isArray(metadata.models)).toBe(true)
      expect(Array.isArray(metadata.languages)).toBe(true)
    })

    it('should return 404 for non-existent conversation', async () => {
      const response = await request(baseUrl)
        .get('/api/conversations/non-existent')
        .set('Authorization', `Bearer ${validToken}`)

      expect(response.status).toBe(404)
      expect(response.body.error.code).toBe('NOT_FOUND')
    })

    it('should prevent access to other users conversations', async () => {
      const response = await request(baseUrl)
        .get('/api/conversations/other-user-conv')
        .set('Authorization', `Bearer ${validToken}`)

      expect(response.status).toBe(403)
      expect(response.body.error.code).toBe('FORBIDDEN')
    })

    it('should require authentication', async () => {
      const response = await request(baseUrl)
        .get(`/api/conversations/${conversationId}`)

      expect(response.status).toBe(401)
      expect(response.body.error.code).toBe('UNAUTHORIZED')
    })
  })

  describe('PUT /api/conversations/:id', () => {
    const conversationId = 'conv-123'

    it('should update conversation title', async () => {
      const response = await request(baseUrl)
        .put(`/api/conversations/${conversationId}`)
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          title: 'Updated Title'
        })

      expect(response.status).toBe(200)
      expect(response.body.conversation.title).toBe('Updated Title')
    })

    it('should toggle starred status', async () => {
      const response = await request(baseUrl)
        .put(`/api/conversations/${conversationId}`)
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          starred: true
        })

      expect(response.status).toBe(200)
      expect(response.body.conversation.starred).toBe(true)
    })

    it('should toggle archived status', async () => {
      const response = await request(baseUrl)
        .put(`/api/conversations/${conversationId}`)
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          archived: true
        })

      expect(response.status).toBe(200)
      expect(response.body.conversation.archived).toBe(true)
    })
  })

  describe('DELETE /api/conversations/:id', () => {
    const conversationId = 'conv-123'

    it('should delete conversation', async () => {
      const response = await request(baseUrl)
        .delete(`/api/conversations/${conversationId}`)
        .set('Authorization', `Bearer ${validToken}`)

      expect(response.status).toBe(204)
    })

    it('should cascade delete messages', async () => {
      // Delete conversation
      await request(baseUrl)
        .delete(`/api/conversations/${conversationId}`)
        .set('Authorization', `Bearer ${validToken}`)

      // Verify conversation is deleted
      const response = await request(baseUrl)
        .get(`/api/conversations/${conversationId}`)
        .set('Authorization', `Bearer ${validToken}`)

      expect(response.status).toBe(404)
    })
  })
})