'use client'

import { useSession } from 'next-auth/react'
import { redirect } from 'next/navigation'
import { ChatInterface } from '@/components/chat/chat-interface-new'

export default function ChatPage() {
  const { data: session, status } = useSession({
    required: true,
    onUnauthenticated() {
      redirect('/auth/signin')
    },
  })

  if (status === 'loading') {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-emerald-600 border-t-transparent" />
          <p className="text-sm text-gray-500">Loading your chat session...</p>
        </div>
      </div>
    )
  }

  return <ChatInterface />
}