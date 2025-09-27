'use client';

import { useState, useRef, FormEvent } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Send,
  PanelLeftOpen,
  Sparkles,
  User,
  Bot,
  Plus,
  Settings,
  ChevronDown,
  Loader2,
  ImagePlus,
  Mic,
  Leaf
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { AI_MODELS } from '@/lib/ai-providers';
import { AVAILABLE_TOOLS } from '@/lib/types';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { ThemeToggle } from '@/components/theme-toggle';
import { SettingsModal } from '@/components/settings-modal';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export function ChatInterface() {
  const [selectedModel, setSelectedModel] = useState('gpt-4o-mini');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [enabledTools, setEnabledTools] = useState<string[]>(
    AVAILABLE_TOOLS.filter((tool) => tool.enabled).map((tool) => tool.id)
  );
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const currentModel = AI_MODELS.find((m) => m.id === selectedModel);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, userMessage],
          modelId: selectedModel,
        }),
      });

      if (!response.ok) throw new Error('Failed to get response');

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let assistantMessage = '';
      const assistantId = Date.now().toString();

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          assistantMessage += chunk;

          setMessages(prev => {
            const newMessages = [...prev];
            const lastMessage = newMessages[newMessages.length - 1];

            if (lastMessage?.role === 'assistant' && lastMessage.id === assistantId) {
              lastMessage.content = assistantMessage;
            } else {
              newMessages.push({
                id: assistantId,
                role: 'assistant',
                content: assistantMessage,
              });
            }
            return newMessages;
          });
        }
      }
    } catch (error) {
      console.error('Error:', error);
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please check your API keys in .env.local file.',
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex h-screen bg-background text-foreground">
      {/* Sidebar */}
      <div className={cn(
        "flex flex-col border-r border-border bg-muted/30 transition-all duration-200",
        sidebarOpen ? "w-64" : "w-0 overflow-hidden"
      )}>
        {/* Sidebar Header */}
        <div className="flex flex-col gap-3 p-4 border-b border-border">
          <div className="flex items-center gap-2">
            <Leaf className="h-5 w-5 text-green-600 dark:text-green-500" />
            <span className="font-semibold text-lg">FarmerChat</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="gap-2 text-muted-foreground hover:text-foreground"
          >
            <Plus className="h-4 w-4" />
            New conversation
          </Button>
        </div>

        {/* Chat History */}
        <ScrollArea className="flex-1 p-2">
          <div className="space-y-1">
            <Button variant="ghost" className="w-full justify-start text-left text-muted-foreground hover:text-foreground hover:bg-accent">
              <span className="truncate">Wheat disease diagnosis</span>
            </Button>
            <Button variant="ghost" className="w-full justify-start text-left text-muted-foreground hover:text-foreground hover:bg-accent">
              <span className="truncate">Tomato planting schedule</span>
            </Button>
            <Button variant="ghost" className="w-full justify-start text-left text-muted-foreground hover:text-foreground hover:bg-accent">
              <span className="truncate">Drip irrigation setup</span>
            </Button>
            <Button variant="ghost" className="w-full justify-start text-left text-muted-foreground hover:text-foreground hover:bg-accent">
              <span className="truncate">Pest control strategies</span>
            </Button>
          </div>
        </ScrollArea>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-border">
          <SettingsModal />
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col h-full">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-3 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 flex-shrink-0">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="text-muted-foreground hover:text-foreground"
            >
              <PanelLeftOpen className={cn("h-5 w-5 transition-transform", !sidebarOpen && "rotate-180")} />
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="gap-2 text-sm font-medium hover:bg-accent">
                  <Sparkles className="h-4 w-4 text-violet-500 dark:text-violet-400" />
                  {currentModel?.name}
                  <ChevronDown className="h-3 w-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-56">
                <DropdownMenuLabel>OpenAI Models</DropdownMenuLabel>
                {AI_MODELS.filter(m => m.provider === 'openai').map(model => (
                  <DropdownMenuItem
                    key={model.id}
                    onClick={() => setSelectedModel(model.id)}
                    className={cn(
                      "cursor-pointer",
                      selectedModel === model.id && "bg-accent"
                    )}
                  >
                    {model.name}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuLabel>Google Models</DropdownMenuLabel>
                {AI_MODELS.filter(m => m.provider === 'google').map(model => (
                  <DropdownMenuItem
                    key={model.id}
                    onClick={() => setSelectedModel(model.id)}
                    className={cn(
                      "cursor-pointer",
                      selectedModel === model.id && "bg-accent"
                    )}
                  >
                    {model.name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <div className="flex items-center gap-2">
            {enabledTools.length > 0 && (
              <Badge variant="secondary">
                {enabledTools.length} tools active
              </Badge>
            )}
            <ThemeToggle />
          </div>
        </div>

        {/* Messages Area */}
        <ScrollArea className="flex-1 overflow-y-auto">
          <div className="max-w-4xl mx-auto">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4 py-12">
                <div className="rounded-full bg-gradient-to-r from-green-600 to-emerald-600 dark:from-green-500 dark:to-emerald-500 p-3 mb-6">
                  <Leaf className="h-8 w-8 text-white" />
                </div>
                <h1 className="text-3xl font-semibold mb-2 text-foreground">Welcome to FarmerChat</h1>
                <p className="text-muted-foreground mb-8 max-w-md">
                  Your AI agricultural assistant for crop diagnosis, farming advice, and decision support
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full max-w-xl">
                  <Button
                    variant="outline"
                    className="justify-start text-left h-auto p-4 hover:bg-accent hover:text-accent-foreground border-border"
                  >
                    <div>
                      <div className="font-medium mb-1">Crop Diagnosis</div>
                      <div className="text-xs text-muted-foreground">Identify diseases and pests</div>
                    </div>
                  </Button>
                  <Button
                    variant="outline"
                    className="justify-start text-left h-auto p-4 hover:bg-accent hover:text-accent-foreground border-border"
                  >
                    <div>
                      <div className="font-medium mb-1">Planting Advice</div>
                      <div className="text-xs text-muted-foreground">Best practices for your crops</div>
                    </div>
                  </Button>
                  <Button
                    variant="outline"
                    className="justify-start text-left h-auto p-4 hover:bg-accent hover:text-accent-foreground border-border"
                  >
                    <div>
                      <div className="font-medium mb-1">Weather Analysis</div>
                      <div className="text-xs text-muted-foreground">Climate and seasonal guidance</div>
                    </div>
                  </Button>
                  <Button
                    variant="outline"
                    className="justify-start text-left h-auto p-4 hover:bg-accent hover:text-accent-foreground border-border"
                  >
                    <div>
                      <div className="font-medium mb-1">Irrigation Planning</div>
                      <div className="text-xs text-muted-foreground">Water management strategies</div>
                    </div>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="py-8 px-4">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={cn(
                      "mb-6 flex gap-4",
                      message.role === 'user' && "justify-end"
                    )}
                  >
                    {message.role === 'assistant' && (
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="bg-gradient-to-r from-violet-600 to-indigo-600 dark:from-violet-500 dark:to-indigo-500">
                          <Bot className="h-4 w-4 text-white" />
                        </AvatarFallback>
                      </Avatar>
                    )}
                    <div className={cn(
                      "flex-1 space-y-2",
                      message.role === 'user' && "max-w-2xl"
                    )}>
                      <div className={cn(
                        "rounded-lg px-4 py-3",
                        message.role === 'user'
                          ? "bg-secondary text-secondary-foreground ml-auto"
                          : "bg-muted text-muted-foreground"
                      )}>
                        {message.role === 'user' ? (
                          <p className="text-sm">{message.content}</p>
                        ) : (
                          <div className="prose prose-sm dark:prose-invert max-w-none">
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                              {message.content}
                            </ReactMarkdown>
                          </div>
                        )}
                      </div>
                    </div>
                    {message.role === 'user' && (
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="bg-secondary">
                          <User className="h-4 w-4" />
                        </AvatarFallback>
                      </Avatar>
                    )}
                  </div>
                ))}
                {isLoading && (
                  <div className="flex gap-4 mb-6">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-gradient-to-r from-violet-600 to-indigo-600 dark:from-violet-500 dark:to-indigo-500">
                        <Bot className="h-4 w-4 text-white" />
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex items-center gap-2 px-4 py-3 bg-muted rounded-lg">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span className="text-sm text-muted-foreground">Thinking...</span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Input Area */}
        <div className="border-t border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 p-4 flex-shrink-0">
          <form onSubmit={handleSubmit} className="max-w-4xl mx-auto">
            <div className="relative">
              <div className="absolute left-2 bottom-2 flex gap-1">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 hover:bg-accent"
                  onClick={() => console.log('Upload image')}
                >
                  <ImagePlus className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 hover:bg-accent"
                  onClick={() => console.log('Start voice input')}
                >
                  <Mic className="h-4 w-4" />
                </Button>
              </div>
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about crops, diseases, farming practices..."
                className="min-h-[60px] w-full resize-none bg-background border-input px-20 pr-12 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit(e as any);
                  }
                }}
              />
              <Button
                type="submit"
                size="icon"
                disabled={isLoading || !input.trim()}
                className="absolute bottom-2 right-2 h-8 w-8"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex items-center justify-between mt-2">
              <p className="text-xs text-muted-foreground">
                {currentModel?.provider === 'openai' ? 'OpenAI' : 'Google'} • {currentModel?.name}
              </p>
              <p className="text-xs text-muted-foreground">
                Press Enter to send, Shift+Enter for new line
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}