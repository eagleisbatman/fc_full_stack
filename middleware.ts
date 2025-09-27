import { withAuth } from 'next-auth/middleware'
import { NextResponse } from 'next/server'

export default withAuth(
  function middleware(req) {
    // T025: Custom middleware logic
    const token = req.nextauth.token
    const pathname = req.nextUrl.pathname

    // Check if user is accessing admin routes
    if (pathname.startsWith('/admin') && token?.email) {
      // Add admin check logic here if needed
    }

    return NextResponse.next()
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        const pathname = req.nextUrl.pathname

        // Public routes that don't require authentication
        const publicRoutes = ['/', '/auth/signin', '/auth/error', '/api/auth']

        // Check if the route is public
        const isPublicRoute = publicRoutes.some((route) =>
          pathname.startsWith(route)
        )

        // Allow public routes without authentication
        if (isPublicRoute) {
          return true
        }

        // All other routes require authentication
        return !!token
      },
    },
    pages: {
      signIn: '/auth/signin',
      error: '/auth/error',
    },
  }
)

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     * - api routes that should be public
     */
    '/((?!_next/static|_next/image|favicon.ico|public|api/public).*)',
  ],
}