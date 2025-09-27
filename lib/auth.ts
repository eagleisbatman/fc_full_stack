import { NextAuthOptions } from 'next-auth'
import GoogleProvider from 'next-auth/providers/google'
import { PrismaAdapter } from '@auth/prisma-adapter'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma) as any,
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      authorization: {
        params: {
          prompt: 'consent',
          access_type: 'offline',
          response_type: 'code'
        }
      }
    })
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      // T023: Only allow sign-in from specific domains
      if (user.email) {
        const allowedDomains = ['digitalgreen.org', 'digitalgreentrust.org']
        const emailDomain = user.email.split('@')[1]

        if (!allowedDomains.includes(emailDomain)) {
          return false // Reject sign-in
        }

        // Check if user exists
        const existingUser = await prisma.user.findUnique({
          where: { email: user.email }
        })

        if (existingUser && !existingUser.domain) {
          // Update existing user with domain if not set
          await prisma.user.update({
            where: { email: user.email },
            data: {
              domain: emailDomain,
              emailVerified: existingUser.emailVerified || new Date()
            }
          })
        }
      }

      return true
    },
    async session({ session, token, user }) {
      // Add user ID to session
      if (session.user) {
        // For JWT strategy, user info comes from token
        if (token?.sub) {
          session.user.id = token.sub

          // Get user from database by email
          if (session.user.email) {
            const dbUser = await prisma.user.findUnique({
              where: { email: session.user.email },
              select: {
                id: true,
                language: true,
                timezone: true,
                location: true,
                domain: true
              }
            })

            if (dbUser) {
              session.user.id = dbUser.id
              session.user.language = dbUser.language
              session.user.timezone = dbUser.timezone
              session.user.location = dbUser.location
              session.user.domain = dbUser.domain
            }
          }
        }
      }

      return session
    },
    async redirect({ url, baseUrl }) {
      // Redirect to chat after sign-in
      if (url === baseUrl || url === `${baseUrl}/`) {
        return `${baseUrl}/chat`
      }

      // Allow relative callback URLs
      if (url.startsWith('/')) {
        return `${baseUrl}${url}`
      }

      // Allow callback URLs on the same origin
      if (new URL(url).origin === baseUrl) {
        return url
      }

      return baseUrl
    }
  },
  pages: {
    signIn: '/auth/signin',
    error: '/auth/error',
  },
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  secret: process.env.NEXTAUTH_SECRET,
  debug: process.env.NODE_ENV === 'development',
}

// Type extensions for TypeScript
declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      email: string
      name?: string | null
      image?: string | null
      language?: string
      timezone?: string
      location?: any
      domain?: string
    }
  }
}