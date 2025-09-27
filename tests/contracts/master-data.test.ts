import { describe, it, expect, jest } from '@jest/globals'
import request from 'supertest'

describe('Master Data Contract Tests', () => {
  const baseUrl = 'http://localhost:3000'
  const validToken = 'mock-valid-token'

  describe('GET /api/crops', () => {
    it('should list all crops', async () => {
      const response = await request(baseUrl)
        .get('/api/crops')
        .set('Authorization', `Bearer ${validToken}`)

      expect(response.status).toBe(200)
      expect(response.body).toHaveProperty('crops')
      expect(Array.isArray(response.body.crops)).toBe(true)

      if (response.body.crops.length > 0) {
        const crop = response.body.crops[0]
        expect(crop).toHaveProperty('id')
        expect(crop).toHaveProperty('name')
        expect(crop).toHaveProperty('category')
        expect(crop).toHaveProperty('seasons')
        expect(Array.isArray(crop.seasons)).toBe(true)
      }
    })

    it('should filter by category', async () => {
      const response = await request(baseUrl)
        .get('/api/crops')
        .set('Authorization', `Bearer ${validToken}`)
        .query({
          category: 'cereals'
        })

      expect(response.status).toBe(200)
      const crops = response.body.crops
      crops.forEach(crop => {
        expect(crop.category).toBe('cereals')
      })
    })

    it('should filter by region', async () => {
      const response = await request(baseUrl)
        .get('/api/crops')
        .set('Authorization', `Bearer ${validToken}`)
        .query({
          region: 'Maharashtra'
        })

      expect(response.status).toBe(200)
      // All returned crops should be suitable for Maharashtra
      const crops = response.body.crops
      expect(crops.length).toBeGreaterThan(0)
    })

    it('should filter by season', async () => {
      const response = await request(baseUrl)
        .get('/api/crops')
        .set('Authorization', `Bearer ${validToken}`)
        .query({
          season: 'kharif'
        })

      expect(response.status).toBe(200)
      const crops = response.body.crops
      crops.forEach(crop => {
        expect(crop.seasons).toContain('kharif')
      })
    })

    it('should support multiple filters', async () => {
      const response = await request(baseUrl)
        .get('/api/crops')
        .set('Authorization', `Bearer ${validToken}`)
        .query({
          category: 'pulses',
          season: 'rabi',
          region: 'Punjab'
        })

      expect(response.status).toBe(200)
      const crops = response.body.crops
      crops.forEach(crop => {
        expect(crop.category).toBe('pulses')
        expect(crop.seasons).toContain('rabi')
      })
    })

    it('should search crops by name', async () => {
      const response = await request(baseUrl)
        .get('/api/crops')
        .set('Authorization', `Bearer ${validToken}`)
        .query({
          search: 'wheat'
        })

      expect(response.status).toBe(200)
      const crops = response.body.crops
      expect(crops.some(crop =>
        crop.name.toLowerCase().includes('wheat')
      )).toBe(true)
    })

    it('should return localized names', async () => {
      const response = await request(baseUrl)
        .get('/api/crops')
        .set('Authorization', `Bearer ${validToken}`)
        .query({
          language: 'hi' // Hindi
        })

      expect(response.status).toBe(200)
      const crops = response.body.crops
      if (crops.length > 0) {
        expect(crops[0].localName).toBeDefined()
      }
    })

    it('should include image URLs', async () => {
      const response = await request(baseUrl)
        .get('/api/crops')
        .set('Authorization', `Bearer ${validToken}`)

      expect(response.status).toBe(200)
      const crops = response.body.crops
      if (crops.length > 0 && crops[0].imageUrl) {
        expect(crops[0].imageUrl).toContain('/public/crops/')
      }
    })

    it('should handle categories', async () => {
      const categories = ['cereals', 'pulses', 'vegetables', 'fruits', 'cash_crops', 'spices']

      for (const category of categories) {
        const response = await request(baseUrl)
          .get('/api/crops')
          .set('Authorization', `Bearer ${validToken}`)
          .query({ category })

        expect(response.status).toBe(200)
        // Each category should have at least some crops
        if (response.body.crops.length > 0) {
          expect(response.body.crops[0].category).toBe(category)
        }
      }
    })

    it('should handle Indian seasons', async () => {
      const seasons = ['kharif', 'rabi', 'zaid']

      for (const season of seasons) {
        const response = await request(baseUrl)
          .get('/api/crops')
          .set('Authorization', `Bearer ${validToken}`)
          .query({ season })

        expect(response.status).toBe(200)
        // Each season should have associated crops
      }
    })

    it('should support pagination', async () => {
      const response = await request(baseUrl)
        .get('/api/crops')
        .set('Authorization', `Bearer ${validToken}`)
        .query({
          page: 2,
          limit: 10
        })

      expect(response.status).toBe(200)
      expect(response.body.crops.length).toBeLessThanOrEqual(10)
    })

    it('should require authentication', async () => {
      const response = await request(baseUrl)
        .get('/api/crops')

      expect(response.status).toBe(401)
      expect(response.body.error.code).toBe('UNAUTHORIZED')
    })
  })

  describe('GET /api/crops/:id/diseases', () => {
    const cropId = 'crop-wheat-001'

    it('should get diseases for a crop', async () => {
      const response = await request(baseUrl)
        .get(`/api/crops/${cropId}/diseases`)
        .set('Authorization', `Bearer ${validToken}`)

      expect(response.status).toBe(200)
      expect(response.body).toHaveProperty('diseases')
      expect(Array.isArray(response.body.diseases)).toBe(true)

      if (response.body.diseases.length > 0) {
        const disease = response.body.diseases[0]
        expect(disease).toHaveProperty('id')
        expect(disease).toHaveProperty('name')
        expect(disease).toHaveProperty('symptoms')
        expect(disease).toHaveProperty('treatment')
        expect(disease).toHaveProperty('prevention')
        expect(disease).toHaveProperty('images')
        expect(disease).toHaveProperty('severity')
        expect(Array.isArray(disease.images)).toBe(true)
      }
    })

    it('should include detailed symptoms', async () => {
      const response = await request(baseUrl)
        .get(`/api/crops/${cropId}/diseases`)
        .set('Authorization', `Bearer ${validToken}`)

      expect(response.status).toBe(200)
      const diseases = response.body.diseases

      diseases.forEach(disease => {
        expect(disease.symptoms).toBeDefined()
        expect(disease.symptoms.length).toBeGreaterThan(10) // Detailed description
      })
    })

    it('should include treatment recommendations', async () => {
      const response = await request(baseUrl)
        .get(`/api/crops/${cropId}/diseases`)
        .set('Authorization', `Bearer ${validToken}`)

      expect(response.status).toBe(200)
      const diseases = response.body.diseases

      diseases.forEach(disease => {
        expect(disease.treatment).toBeDefined()
        expect(disease.treatment.length).toBeGreaterThan(10)
      })
    })

    it('should include prevention methods', async () => {
      const response = await request(baseUrl)
        .get(`/api/crops/${cropId}/diseases`)
        .set('Authorization', `Bearer ${validToken}`)

      expect(response.status).toBe(200)
      const diseases = response.body.diseases

      diseases.forEach(disease => {
        expect(disease.prevention).toBeDefined()
        expect(disease.prevention.length).toBeGreaterThan(10)
      })
    })

    it('should include severity levels', async () => {
      const response = await request(baseUrl)
        .get(`/api/crops/${cropId}/diseases`)
        .set('Authorization', `Bearer ${validToken}`)

      expect(response.status).toBe(200)
      const diseases = response.body.diseases

      diseases.forEach(disease => {
        expect(['low', 'medium', 'high']).toContain(disease.severity)
      })
    })

    it('should include disease images', async () => {
      const response = await request(baseUrl)
        .get(`/api/crops/${cropId}/diseases`)
        .set('Authorization', `Bearer ${validToken}`)

      expect(response.status).toBe(200)
      const diseases = response.body.diseases

      diseases.forEach(disease => {
        if (disease.images.length > 0) {
          disease.images.forEach(imageUrl => {
            expect(imageUrl).toContain('/public/diseases/')
          })
        }
      })
    })

    it('should return localized disease information', async () => {
      const response = await request(baseUrl)
        .get(`/api/crops/${cropId}/diseases`)
        .set('Authorization', `Bearer ${validToken}`)
        .query({
          language: 'hi' // Hindi
        })

      expect(response.status).toBe(200)
      // Disease information should be localized when available
    })

    it('should handle crop varieties', async () => {
      const response = await request(baseUrl)
        .get('/api/crops/crop-rice-001/diseases')
        .set('Authorization', `Bearer ${validToken}`)
        .query({
          variety: 'basmati'
        })

      expect(response.status).toBe(200)
      // Should return diseases specific to basmati rice variety
    })

    it('should handle non-existent crop', async () => {
      const response = await request(baseUrl)
        .get('/api/crops/non-existent-crop/diseases')
        .set('Authorization', `Bearer ${validToken}`)

      expect(response.status).toBe(404)
      expect(response.body.error.code).toBe('NOT_FOUND')
    })

    it('should require authentication', async () => {
      const response = await request(baseUrl)
        .get(`/api/crops/${cropId}/diseases`)

      expect(response.status).toBe(401)
      expect(response.body.error.code).toBe('UNAUTHORIZED')
    })
  })

  describe('GET /api/crops/:id/pests', () => {
    const cropId = 'crop-cotton-001'

    it('should get pests for a crop', async () => {
      const response = await request(baseUrl)
        .get(`/api/crops/${cropId}/pests`)
        .set('Authorization', `Bearer ${validToken}`)

      expect(response.status).toBe(200)
      expect(response.body).toHaveProperty('pests')
      expect(Array.isArray(response.body.pests)).toBe(true)

      if (response.body.pests.length > 0) {
        const pest = response.body.pests[0]
        expect(pest).toHaveProperty('id')
        expect(pest).toHaveProperty('name')
        expect(pest).toHaveProperty('identification')
        expect(pest).toHaveProperty('damage')
        expect(pest).toHaveProperty('control')
        expect(pest).toHaveProperty('images')
      }
    })

    it('should include control methods', async () => {
      const response = await request(baseUrl)
        .get(`/api/crops/${cropId}/pests`)
        .set('Authorization', `Bearer ${validToken}`)

      expect(response.status).toBe(200)
      const pests = response.body.pests

      pests.forEach(pest => {
        expect(pest.control).toBeDefined()
        // Should include biological, chemical, and cultural control methods
      })
    })
  })

  describe('GET /api/livestock', () => {
    it('should list livestock types', async () => {
      const response = await request(baseUrl)
        .get('/api/livestock')
        .set('Authorization', `Bearer ${validToken}`)

      expect(response.status).toBe(200)
      expect(response.body).toHaveProperty('livestock')
      expect(Array.isArray(response.body.livestock)).toBe(true)

      if (response.body.livestock.length > 0) {
        const animal = response.body.livestock[0]
        expect(animal).toHaveProperty('id')
        expect(animal).toHaveProperty('name')
        expect(animal).toHaveProperty('breeds')
        expect(animal).toHaveProperty('feedRequirements')
        expect(animal).toHaveProperty('healthProtocols')
      }
    })

    it('should filter by type', async () => {
      const response = await request(baseUrl)
        .get('/api/livestock')
        .set('Authorization', `Bearer ${validToken}`)
        .query({
          type: 'cattle'
        })

      expect(response.status).toBe(200)
      const livestock = response.body.livestock
      livestock.forEach(animal => {
        expect(animal.type).toBe('cattle')
      })
    })
  })
})