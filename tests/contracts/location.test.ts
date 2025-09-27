import { describe, it, expect, jest } from '@jest/globals'
import request from 'supertest'

describe('Location Contract Tests', () => {
  const baseUrl = 'http://localhost:3000'
  const validToken = 'mock-valid-token'

  describe('POST /api/location/reverse-geocode', () => {
    it('should reverse geocode coordinates', async () => {
      const response = await request(baseUrl)
        .post('/api/location/reverse-geocode')
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          latitude: 19.0760,
          longitude: 72.8777
        })

      expect(response.status).toBe(200)
      expect(response.body).toHaveProperty('location')
      expect(response.body.location).toHaveProperty('country')
      expect(response.body.location).toHaveProperty('state')
      expect(response.body.location).toHaveProperty('district')
      expect(response.body.location).toHaveProperty('displayName')
      expect(response.body).toHaveProperty('confidence')
    })

    it('should include administrative hierarchy', async () => {
      const response = await request(baseUrl)
        .post('/api/location/reverse-geocode')
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          latitude: 28.6139,
          longitude: 77.2090 // Delhi coordinates
        })

      expect(response.status).toBe(200)
      const location = response.body.location
      expect(location.country).toBe('India')
      expect(location.state).toBeDefined()
      expect(location.district).toBeDefined()
      if (location.block) expect(location.block).toBeDefined()
      if (location.village) expect(location.village).toBeDefined()
    })

    it('should support language parameter', async () => {
      const response = await request(baseUrl)
        .post('/api/location/reverse-geocode')
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          latitude: 13.0827,
          longitude: 80.2707, // Chennai coordinates
          language: 'ta' // Tamil
        })

      expect(response.status).toBe(200)
      expect(response.body.location.displayName).toBeDefined()
      // Display name should be in Tamil when available
    })

    it('should include OpenStreetMap ID', async () => {
      const response = await request(baseUrl)
        .post('/api/location/reverse-geocode')
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          latitude: 12.9716,
          longitude: 77.5946 // Bangalore coordinates
        })

      expect(response.status).toBe(200)
      expect(response.body.osmId).toBeDefined()
      expect(typeof response.body.osmId).toBe('string')
    })

    it('should handle rural locations', async () => {
      const response = await request(baseUrl)
        .post('/api/location/reverse-geocode')
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          latitude: 26.8467,
          longitude: 80.9462 // Rural Uttar Pradesh
        })

      expect(response.status).toBe(200)
      const location = response.body.location
      expect(location.country).toBe('India')
      expect(location.state).toBeDefined()
      expect(location.district).toBeDefined()
      // Rural areas should have block/village info when available
    })

    it('should handle African locations', async () => {
      const response = await request(baseUrl)
        .post('/api/location/reverse-geocode')
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          latitude: -1.2921,
          longitude: 36.8219 // Nairobi, Kenya
        })

      expect(response.status).toBe(200)
      expect(response.body.location.country).toMatch(/Kenya/i)
    })

    it('should handle South American locations', async () => {
      const response = await request(baseUrl)
        .post('/api/location/reverse-geocode')
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          latitude: -23.5505,
          longitude: -46.6333 // São Paulo, Brazil
        })

      expect(response.status).toBe(200)
      expect(response.body.location.country).toMatch(/Brazil/i)
    })

    it('should cache results', async () => {
      const coords = { latitude: 28.6139, longitude: 77.2090 }

      // First request
      const response1 = await request(baseUrl)
        .post('/api/location/reverse-geocode')
        .set('Authorization', `Bearer ${validToken}`)
        .send(coords)

      // Second request (should be cached)
      const response2 = await request(baseUrl)
        .post('/api/location/reverse-geocode')
        .set('Authorization', `Bearer ${validToken}`)
        .send(coords)

      expect(response1.status).toBe(200)
      expect(response2.status).toBe(200)
      expect(response2.headers['x-cache']).toBe('hit')
      expect(response1.body).toEqual(response2.body)
    })

    it('should validate coordinate ranges', async () => {
      const response = await request(baseUrl)
        .post('/api/location/reverse-geocode')
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          latitude: 91, // Invalid: >90
          longitude: 181 // Invalid: >180
        })

      expect(response.status).toBe(400)
      expect(response.body.error.code).toBe('VALIDATION_ERROR')
    })

    it('should handle ocean coordinates', async () => {
      const response = await request(baseUrl)
        .post('/api/location/reverse-geocode')
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          latitude: 0,
          longitude: 0 // Atlantic Ocean
        })

      expect(response.status).toBe(200)
      expect(response.body.location.displayName).toContain('Ocean')
      expect(response.body.confidence).toBeLessThan(0.5)
    })

    it('should enforce rate limits', async () => {
      // Send 101 requests (limit is 100/hour)
      const requests = Array(101).fill(null).map(() =>
        request(baseUrl)
          .post('/api/location/reverse-geocode')
          .set('Authorization', `Bearer ${validToken}`)
          .send({
            latitude: 28.6139,
            longitude: 77.2090
          })
      )

      const responses = await Promise.all(requests)
      const rateLimited = responses.filter(r => r.status === 429)

      expect(rateLimited.length).toBeGreaterThan(0)
    })

    it('should require authentication', async () => {
      const response = await request(baseUrl)
        .post('/api/location/reverse-geocode')
        .send({
          latitude: 28.6139,
          longitude: 77.2090
        })

      expect(response.status).toBe(401)
      expect(response.body.error.code).toBe('UNAUTHORIZED')
    })
  })

  describe('GET /api/location/hierarchy', () => {
    it('should get location hierarchy for country', async () => {
      const response = await request(baseUrl)
        .get('/api/location/hierarchy')
        .set('Authorization', `Bearer ${validToken}`)
        .query({
          country: 'India'
        })

      expect(response.status).toBe(200)
      expect(response.body).toHaveProperty('locations')
      expect(Array.isArray(response.body.locations)).toBe(true)

      const rootLocation = response.body.locations[0]
      expect(rootLocation.type).toBe('country')
      expect(rootLocation.name).toBe('India')
      expect(Array.isArray(rootLocation.children)).toBe(true)
    })

    it('should get hierarchy for state', async () => {
      const response = await request(baseUrl)
        .get('/api/location/hierarchy')
        .set('Authorization', `Bearer ${validToken}`)
        .query({
          country: 'India',
          state: 'Maharashtra'
        })

      expect(response.status).toBe(200)
      const locations = response.body.locations

      // Should have districts under Maharashtra
      const maharashtra = locations.find(l => l.name === 'Maharashtra')
      expect(maharashtra).toBeDefined()
      expect(maharashtra.children.length).toBeGreaterThan(0)
      expect(maharashtra.children[0].type).toBe('district')
    })

    it('should get hierarchy for district', async () => {
      const response = await request(baseUrl)
        .get('/api/location/hierarchy')
        .set('Authorization', `Bearer ${validToken}`)
        .query({
          country: 'India',
          state: 'Maharashtra',
          district: 'Pune'
        })

      expect(response.status).toBe(200)
      const locations = response.body.locations

      // Should have blocks/talukas under Pune
      const pune = locations.find(l => l.name === 'Pune')
      expect(pune).toBeDefined()
      if (pune.children) {
        expect(pune.children[0].type).toMatch(/block|taluka/)
      }
    })

    it('should return nested structure', async () => {
      const response = await request(baseUrl)
        .get('/api/location/hierarchy')
        .set('Authorization', `Bearer ${validToken}`)
        .query({
          country: 'India',
          state: 'Tamil Nadu'
        })

      expect(response.status).toBe(200)

      function validateNode(node) {
        expect(node).toHaveProperty('id')
        expect(node).toHaveProperty('name')
        expect(node).toHaveProperty('type')

        if (node.children && node.children.length > 0) {
          node.children.forEach(validateNode)
        }
      }

      response.body.locations.forEach(validateNode)
    })

    it('should handle invalid location', async () => {
      const response = await request(baseUrl)
        .get('/api/location/hierarchy')
        .set('Authorization', `Bearer ${validToken}`)
        .query({
          country: 'InvalidCountry'
        })

      expect(response.status).toBe(404)
      expect(response.body.error.code).toBe('NOT_FOUND')
    })

    it('should support African countries', async () => {
      const response = await request(baseUrl)
        .get('/api/location/hierarchy')
        .set('Authorization', `Bearer ${validToken}`)
        .query({
          country: 'Kenya'
        })

      expect(response.status).toBe(200)
      expect(response.body.locations[0].name).toBe('Kenya')
      expect(response.body.locations[0].children.length).toBeGreaterThan(0)
    })

    it('should support South American countries', async () => {
      const response = await request(baseUrl)
        .get('/api/location/hierarchy')
        .set('Authorization', `Bearer ${validToken}`)
        .query({
          country: 'Brazil'
        })

      expect(response.status).toBe(200)
      expect(response.body.locations[0].name).toBe('Brazil')
      expect(response.body.locations[0].children.length).toBeGreaterThan(0)
    })

    it('should cache hierarchy data', async () => {
      const query = { country: 'India', state: 'Karnataka' }

      // First request
      const response1 = await request(baseUrl)
        .get('/api/location/hierarchy')
        .set('Authorization', `Bearer ${validToken}`)
        .query(query)

      // Second request
      const response2 = await request(baseUrl)
        .get('/api/location/hierarchy')
        .set('Authorization', `Bearer ${validToken}`)
        .query(query)

      expect(response1.status).toBe(200)
      expect(response2.status).toBe(200)
      expect(response2.headers['x-cache']).toBe('hit')
    })

    it('should require authentication', async () => {
      const response = await request(baseUrl)
        .get('/api/location/hierarchy')
        .query({
          country: 'India'
        })

      expect(response.status).toBe(401)
      expect(response.body.error.code).toBe('UNAUTHORIZED')
    })
  })
})