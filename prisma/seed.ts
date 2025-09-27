import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  // T022: Seed master crop data
  const crops = [
    // Cereals
    {
      name: 'Wheat',
      scientificName: 'Triticum aestivum',
      category: 'cereals',
      nameTranslations: {
        hi: 'गेहूं',
        ta: 'கோதுமை',
        te: 'గోధుమ',
        sw: 'Ngano',
        es: 'Trigo',
        pt: 'Trigo'
      },
      seasons: ['rabi'],
      duration: 120,
      regions: ['Punjab', 'Haryana', 'Uttar Pradesh', 'Madhya Pradesh', 'Rajasthan']
    },
    {
      name: 'Rice',
      scientificName: 'Oryza sativa',
      category: 'cereals',
      nameTranslations: {
        hi: 'चावल',
        ta: 'அரிசி',
        te: 'బియ్యం',
        sw: 'Mchele',
        es: 'Arroz',
        pt: 'Arroz'
      },
      seasons: ['kharif', 'rabi'],
      duration: 120,
      regions: ['West Bengal', 'Punjab', 'Uttar Pradesh', 'Andhra Pradesh', 'Tamil Nadu']
    },
    {
      name: 'Maize',
      scientificName: 'Zea mays',
      category: 'cereals',
      nameTranslations: {
        hi: 'मक्का',
        ta: 'மக்காச்சோளம்',
        te: 'మొక్కజొన్న',
        sw: 'Mahindi',
        es: 'Maíz',
        pt: 'Milho'
      },
      seasons: ['kharif', 'rabi'],
      duration: 90,
      regions: ['Karnataka', 'Andhra Pradesh', 'Tamil Nadu', 'Rajasthan', 'Madhya Pradesh']
    },

    // Pulses
    {
      name: 'Chickpea',
      scientificName: 'Cicer arietinum',
      category: 'pulses',
      nameTranslations: {
        hi: 'चना',
        ta: 'கொண்டைக்கடலை',
        te: 'శనగలు',
        sw: 'Ngano',
        es: 'Garbanzo',
        pt: 'Grão-de-bico'
      },
      seasons: ['rabi'],
      duration: 100,
      regions: ['Madhya Pradesh', 'Rajasthan', 'Maharashtra', 'Uttar Pradesh', 'Karnataka']
    },
    {
      name: 'Pigeon Pea',
      scientificName: 'Cajanus cajan',
      category: 'pulses',
      nameTranslations: {
        hi: 'अरहर',
        ta: 'துவரை',
        te: 'కందిపప్పు',
        sw: 'Mbaazi',
        es: 'Guandú',
        pt: 'Feijão-guandu'
      },
      seasons: ['kharif'],
      duration: 160,
      regions: ['Maharashtra', 'Karnataka', 'Madhya Pradesh', 'Andhra Pradesh', 'Gujarat']
    },

    // Vegetables
    {
      name: 'Tomato',
      scientificName: 'Solanum lycopersicum',
      category: 'vegetables',
      nameTranslations: {
        hi: 'टमाटर',
        ta: 'தக்காளி',
        te: 'టమాటా',
        sw: 'Nyanya',
        es: 'Tomate',
        pt: 'Tomate'
      },
      seasons: ['kharif', 'rabi', 'zaid'],
      duration: 75,
      regions: ['Andhra Pradesh', 'Karnataka', 'Maharashtra', 'Madhya Pradesh', 'Gujarat']
    },
    {
      name: 'Potato',
      scientificName: 'Solanum tuberosum',
      category: 'vegetables',
      nameTranslations: {
        hi: 'आलू',
        ta: 'உருளைக்கிழங்கு',
        te: 'బంగాళాదుంప',
        sw: 'Viazi',
        es: 'Papa',
        pt: 'Batata'
      },
      seasons: ['rabi', 'kharif'],
      duration: 90,
      regions: ['Uttar Pradesh', 'West Bengal', 'Bihar', 'Gujarat', 'Madhya Pradesh']
    },
    {
      name: 'Onion',
      scientificName: 'Allium cepa',
      category: 'vegetables',
      nameTranslations: {
        hi: 'प्याज',
        ta: 'வெங்காயம்',
        te: 'ఉల్లిపాయ',
        sw: 'Kitunguu',
        es: 'Cebolla',
        pt: 'Cebola'
      },
      seasons: ['rabi', 'kharif'],
      duration: 120,
      regions: ['Maharashtra', 'Karnataka', 'Gujarat', 'Bihar', 'Madhya Pradesh']
    },

    // Fruits
    {
      name: 'Mango',
      scientificName: 'Mangifera indica',
      category: 'fruits',
      nameTranslations: {
        hi: 'आम',
        ta: 'மாம்பழம்',
        te: 'మామిడి',
        sw: 'Embe',
        es: 'Mango',
        pt: 'Manga'
      },
      seasons: ['kharif'],
      duration: 365,
      regions: ['Uttar Pradesh', 'Andhra Pradesh', 'Karnataka', 'Bihar', 'Gujarat']
    },
    {
      name: 'Banana',
      scientificName: 'Musa',
      category: 'fruits',
      nameTranslations: {
        hi: 'केला',
        ta: 'வாழைப்பழம்',
        te: 'అరటిపండు',
        sw: 'Ndizi',
        es: 'Plátano',
        pt: 'Banana'
      },
      seasons: ['kharif', 'rabi', 'zaid'],
      duration: 365,
      regions: ['Tamil Nadu', 'Gujarat', 'Andhra Pradesh', 'Maharashtra', 'Karnataka']
    },

    // Cash Crops
    {
      name: 'Cotton',
      scientificName: 'Gossypium',
      category: 'cash_crops',
      nameTranslations: {
        hi: 'कपास',
        ta: 'பருத்தி',
        te: 'పత్తి',
        sw: 'Pamba',
        es: 'Algodón',
        pt: 'Algodão'
      },
      seasons: ['kharif'],
      duration: 180,
      regions: ['Gujarat', 'Maharashtra', 'Telangana', 'Andhra Pradesh', 'Punjab']
    },
    {
      name: 'Sugarcane',
      scientificName: 'Saccharum officinarum',
      category: 'cash_crops',
      nameTranslations: {
        hi: 'गन्ना',
        ta: 'கரும்பு',
        te: 'చెరుకు',
        sw: 'Miwa',
        es: 'Caña de azúcar',
        pt: 'Cana-de-açúcar'
      },
      seasons: ['kharif', 'rabi'],
      duration: 365,
      regions: ['Uttar Pradesh', 'Maharashtra', 'Karnataka', 'Tamil Nadu', 'Gujarat']
    }
  ]

  // Insert crops
  for (const crop of crops) {
    const createdCrop = await prisma.crop.create({
      data: crop
    })

    // Add varieties for major crops
    if (crop.name === 'Wheat') {
      await prisma.cropVariety.createMany({
        data: [
          {
            cropId: createdCrop.id,
            name: 'HD 2967',
            code: 'HD2967',
            yield: '5.0-5.5',
            duration: 115,
            resistance: ['rust', 'lodging'],
            suitableRegions: ['Punjab', 'Haryana', 'Western UP']
          },
          {
            cropId: createdCrop.id,
            name: 'PBW 343',
            code: 'PBW343',
            yield: '4.5-5.0',
            duration: 120,
            resistance: ['yellow_rust', 'brown_rust'],
            suitableRegions: ['Punjab', 'Haryana', 'Rajasthan']
          }
        ]
      })

      // Add diseases
      await prisma.cropDisease.createMany({
        data: [
          {
            cropId: createdCrop.id,
            name: 'Yellow Rust',
            symptoms: 'Yellow to orange pustules arranged in stripes on leaves',
            causes: 'Fungus Puccinia striiformis, favored by cool and humid conditions',
            prevention: 'Use resistant varieties, avoid excess nitrogen, timely sowing',
            treatment: 'Spray Propiconazole 25% EC @ 0.1% or Mancozeb 75% WP @ 2-2.5g/liter',
            translations: {
              hi: { name: 'पीली रतुआ' },
              ta: { name: 'மஞ்சள் துரு' }
            },
            imageUrls: []
          },
          {
            cropId: createdCrop.id,
            name: 'Powdery Mildew',
            symptoms: 'White powdery growth on leaves, stems, and grains',
            causes: 'Fungus Blumeria graminis, spreads through wind',
            prevention: 'Maintain proper plant spacing, avoid late sowing',
            treatment: 'Apply sulfur-based fungicides or Triadimefon @ 0.1%',
            translations: {
              hi: { name: 'चूर्णिल आसिता' },
              ta: { name: 'தூள் பூஞ்சை' }
            },
            imageUrls: []
          }
        ]
      })

      // Add pests
      await prisma.cropPest.createMany({
        data: [
          {
            cropId: createdCrop.id,
            name: 'Aphid',
            identification: 'Small, soft-bodied insects, green to black in color',
            damage: 'Sucks sap, causes yellowing, stunted growth, transmits viruses',
            control: 'Spray Dimethoate 30% EC @ 1.5ml/liter or use neem oil',
            translations: {
              hi: { name: 'माहू' },
              ta: { name: 'அசுவினி' }
            },
            imageUrls: []
          }
        ]
      })
    }

    if (crop.name === 'Rice') {
      await prisma.cropVariety.createMany({
        data: [
          {
            cropId: createdCrop.id,
            name: 'Basmati 1121',
            code: 'B1121',
            yield: '4.0-4.5',
            duration: 140,
            resistance: ['blast'],
            suitableRegions: ['Punjab', 'Haryana', 'Western UP']
          },
          {
            cropId: createdCrop.id,
            name: 'Swarna',
            code: 'MTU7029',
            yield: '5.0-6.0',
            duration: 135,
            resistance: ['bacterial_blight'],
            suitableRegions: ['Andhra Pradesh', 'Telangana', 'Karnataka']
          }
        ]
      })
    }
  }

  // T022: Seed sample locations
  const locations = [
    {
      osmId: 'IN-MH-Pune',
      country: 'India',
      state: 'Maharashtra',
      district: 'Pune',
      latitude: 18.5204,
      longitude: 73.8567,
      population: 3124458,
      area: 15643,
      elevation: 560,
      soilType: 'Black soil',
      rainfall: 722,
      mainCrops: ['Sugarcane', 'Rice', 'Wheat', 'Vegetables']
    },
    {
      osmId: 'IN-PB-Ludhiana',
      country: 'India',
      state: 'Punjab',
      district: 'Ludhiana',
      latitude: 30.9010,
      longitude: 75.8573,
      population: 1618879,
      area: 3767,
      elevation: 247,
      soilType: 'Alluvial soil',
      rainfall: 730,
      mainCrops: ['Wheat', 'Rice', 'Cotton', 'Maize']
    },
    {
      osmId: 'KE-Nairobi',
      country: 'Kenya',
      state: 'Nairobi',
      district: 'Nairobi',
      latitude: -1.2921,
      longitude: 36.8219,
      population: 4397073,
      area: 696,
      elevation: 1795,
      soilType: 'Red volcanic soil',
      rainfall: 869,
      mainCrops: ['Maize', 'Beans', 'Vegetables', 'Coffee']
    },
    {
      osmId: 'BR-SP-SaoPaulo',
      country: 'Brazil',
      state: 'São Paulo',
      district: 'São Paulo',
      latitude: -23.5505,
      longitude: -46.6333,
      population: 12325232,
      area: 1521,
      elevation: 760,
      soilType: 'Red latosol',
      rainfall: 1454,
      mainCrops: ['Sugarcane', 'Coffee', 'Oranges', 'Soybeans']
    }
  ]

  for (const location of locations) {
    await prisma.location.create({
      data: location
    })
  }

  console.log('✅ Database seeded successfully!')
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })