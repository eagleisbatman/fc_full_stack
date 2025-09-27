'use client';

import { useState, FormEvent } from 'react';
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
  ChevronDown,
  Loader2,
  ImagePlus,
  Mic,
  Leaf,
  Sprout,
  CloudRain,
  Bug,
  Droplets,
  Menu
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
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [analyzingImage, setAnalyzingImage] = useState(false);

  const currentModel = AI_MODELS.find((m) => m.id === selectedModel);

  // T034: Voice recording handlers
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];

      recorder.ondataavailable = (e) => {
        chunks.push(e.data);
      };

      recorder.onstop = async () => {
        const audioBlob = new Blob(chunks, { type: 'audio/webm' });
        await transcribeAudio(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      recorder.start();
      setMediaRecorder(recorder);
      setIsRecording(true);
    } catch (error) {
      console.error('Error starting recording:', error);
      alert('Could not access microphone. Please check permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorder) {
      mediaRecorder.stop();
      setIsRecording(false);
      setMediaRecorder(null);
    }
  };

  const transcribeAudio = async (audioBlob: Blob) => {
    setIsLoading(true);
    try {
      const formData = new FormData();
      formData.append('audio', audioBlob, 'audio.webm');
      formData.append('model', 'whisper-1');

      const response = await fetch('/api/voice/transcribe', {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        const { text } = await response.json();
        setInput(text);
      } else {
        console.error('Transcription failed');
      }
    } catch (error) {
      console.error('Error transcribing audio:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // T035: Image analysis handlers
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check if current model is Gemini
    if (!selectedModel.includes('gemini')) {
      alert('Image analysis requires a Gemini model. Please select a Gemini model from the dropdown.');
      return;
    }

    // Preview image
    const reader = new FileReader();
    reader.onload = (e) => {
      setImagePreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);

    // Analyze image
    setAnalyzingImage(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('model', selectedModel);

      const response = await fetch('/api/images/analyze', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      if (response.ok && result.analysis) {
        // Format analysis results as a message
        const analysisMessage = formatPlantAnalysis(result.analysis);
        setInput(analysisMessage);
        setImagePreview(null);
      } else {
        alert(result.error?.message || 'Failed to analyze image');
      }
    } catch (error) {
      console.error('Error analyzing image:', error);
      alert('Failed to analyze image');
    } finally {
      setAnalyzingImage(false);
    }
  };

  const formatPlantAnalysis = (analysis: any) => {
    let message = `Plant Health Analysis:\n\n`;

    if (analysis.cropType) {
      message += `🌱 Crop Type: ${analysis.cropType}\n`;
    }

    message += `📊 Health Status: ${analysis.plantHealth} (${analysis.confidence}% confidence)\n`;

    if (analysis.issues?.length > 0) {
      message += `\n⚠️ Issues Detected:\n`;
      analysis.issues.forEach((issue: any) => {
        message += `• ${issue.name} (${issue.type}, ${issue.severity})\n`;
        message += `  ${issue.description}\n`;
      });
    }

    if (analysis.recommendations?.length > 0) {
      message += `\n💡 Recommendations:\n`;
      analysis.recommendations.forEach((rec: any) => {
        const organic = rec.organic ? '🌿' : '';
        message += `• [${rec.priority}] ${organic} ${rec.action}\n`;
      });
    }

    return message;
  };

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

        // T032: Save conversation to database
        try {
          const saveResponse = await fetch('/api/chat/save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              conversationId,
              userMessage: userMessage.content,
              assistantMessage,
              model: selectedModel
            }),
          });

          if (saveResponse.ok) {
            const { conversationId: newConvId } = await saveResponse.json();
            if (newConvId && !conversationId) {
              setConversationId(newConvId);
            }
          }
        } catch (error) {
          console.error('Failed to save conversation:', error);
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

  const quickActions = [
    { icon: Bug, title: 'Crop Diagnosis', desc: 'Identify diseases and pests', color: 'text-red-600 dark:text-red-500' },
    { icon: Sprout, title: 'Planting Advice', desc: 'Best practices for your crops', color: 'text-green-600 dark:text-green-500' },
    { icon: CloudRain, title: 'Weather Analysis', desc: 'Climate and seasonal guidance', color: 'text-blue-600 dark:text-blue-500' },
    { icon: Droplets, title: 'Irrigation Planning', desc: 'Water management strategies', color: 'text-cyan-600 dark:text-cyan-500' },
  ];

  return (
    <div className="flex h-screen bg-gradient-to-b from-background to-muted/20">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={cn(
        "flex flex-col border-r border-border bg-card/50 backdrop-blur-sm transition-all duration-300",
        sidebarOpen ? "w-72 lg:w-80 absolute lg:relative inset-y-0 left-0 z-30 lg:z-auto" : "w-0 overflow-hidden"
      )}>
        {/* Sidebar Header */}
        <div className="p-5 border-b border-border/50">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 shadow-lg shadow-green-500/25">
              <Leaf className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-xl tracking-tight">FarmerChat</h1>
              <p className="text-xs text-muted-foreground">AI Agricultural Assistant</p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="w-full gap-2 hover:bg-green-50 hover:border-green-200 dark:hover:bg-green-900/20 dark:hover:border-green-800 transition-colors"
          >
            <Plus className="h-4 w-4" />
            New Conversation
          </Button>
        </div>

        {/* Chat History */}
        <ScrollArea className="flex-1 p-3">
          <div className="space-y-1">
            {['Wheat disease diagnosis', 'Tomato planting schedule', 'Drip irrigation setup', 'Pest control strategies'].map((chat, i) => (
              <Button
                key={i}
                variant="ghost"
                className="w-full justify-start text-left text-sm font-normal hover:bg-muted/80 transition-colors"
              >
                <span className="truncate">{chat}</span>
              </Button>
            ))}
          </div>
        </ScrollArea>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-border/50">
          <SettingsModal />
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border/50 bg-card/30 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="hover:bg-muted transition-colors"
            >
              <Menu className="h-5 w-5 lg:hidden" />
              <PanelLeftOpen className={cn("h-5 w-5 hidden lg:block transition-transform", !sidebarOpen && "rotate-180")} />
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="gap-2 text-sm font-medium hover:bg-muted transition-colors">
                  <div className="p-1 rounded bg-gradient-to-r from-violet-500 to-purple-600">
                    <Sparkles className="h-3 w-3 text-white" />
                  </div>
                  {currentModel?.name}
                  <ChevronDown className="h-3 w-3 opacity-60" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-64">
                <DropdownMenuLabel>AI Models</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {AI_MODELS.map(model => (
                  <DropdownMenuItem
                    key={model.id}
                    onClick={() => setSelectedModel(model.id)}
                    className={cn(
                      "cursor-pointer",
                      selectedModel === model.id && "bg-muted"
                    )}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span>{model.name}</span>
                      <span className="text-xs text-muted-foreground">{model.provider}</span>
                    </div>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <div className="flex items-center gap-3">
            {enabledTools.length > 0 && (
              <Badge variant="secondary" className="gap-1.5">
                <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                {enabledTools.length} tools active
              </Badge>
            )}
            <ThemeToggle />
          </div>
        </div>

        {/* Messages Area */}
        <ScrollArea className="flex-1">
          <div className="max-w-4xl mx-auto">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center min-h-[70vh] text-center px-4 py-12">
                <div className="relative mb-8">
                  <div className="absolute inset-0 rounded-full bg-gradient-to-r from-green-500 to-emerald-600 blur-2xl opacity-20 animate-pulse" />
                  <div className="relative rounded-full bg-gradient-to-br from-green-500 to-emerald-600 p-5 shadow-2xl">
                    <Leaf className="h-12 w-12 text-white" />
                  </div>
                </div>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-4 bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
                  Welcome to FarmerChat
                </h1>
                <p className="text-base sm:text-lg text-muted-foreground mb-8 sm:mb-12 max-w-lg px-4">
                  Your AI-powered agricultural assistant for smarter farming decisions
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 w-full max-w-2xl px-4">
                  {quickActions.map((action, i) => {
                    const Icon = action.icon;
                    return (
                      <Button
                        key={i}
                        variant="outline"
                        className="h-auto p-4 sm:p-6 justify-start text-left hover:shadow-lg hover:border-green-500/50 transition-all duration-300 group"
                      >
                        <Icon className={cn("h-5 w-5 mr-3", action.color)} />
                        <div>
                          <div className="font-semibold mb-1 group-hover:text-green-600 dark:group-hover:text-green-500 transition-colors">
                            {action.title}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {action.desc}
                          </div>
                        </div>
                      </Button>
                    );
                  })}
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
                      <Avatar className="h-9 w-9">
                        <AvatarFallback className="bg-gradient-to-r from-green-500 to-emerald-600">
                          <Bot className="h-5 w-5 text-white" />
                        </AvatarFallback>
                      </Avatar>
                    )}
                    <div className={cn(
                      "flex-1 space-y-2",
                      message.role === 'user' && "max-w-2xl"
                    )}>
                      <div className={cn(
                        "rounded-2xl px-5 py-3.5 shadow-sm",
                        message.role === 'user'
                          ? "bg-gradient-to-r from-green-600 to-emerald-600 text-white ml-auto"
                          : "bg-card border border-border"
                      )}>
                        {message.role === 'user' ? (
                          <p className="text-sm leading-relaxed">{message.content}</p>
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
                      <Avatar className="h-9 w-9">
                        <AvatarFallback className="bg-muted">
                          <User className="h-5 w-5" />
                        </AvatarFallback>
                      </Avatar>
                    )}
                  </div>
                ))}
                {isLoading && (
                  <div className="flex gap-4 mb-6">
                    <Avatar className="h-9 w-9">
                      <AvatarFallback className="bg-gradient-to-r from-green-500 to-emerald-600">
                        <Bot className="h-5 w-5 text-white" />
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex items-center gap-2 px-5 py-3.5 bg-card border border-border rounded-2xl">
                      <Loader2 className="h-4 w-4 animate-spin text-green-600" />
                      <span className="text-sm text-muted-foreground">Thinking...</span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Input Area */}
        <div className="border-t border-border/50 bg-card/30 backdrop-blur-sm p-4 flex-shrink-0">
          <form onSubmit={handleSubmit} className="max-w-4xl mx-auto">
            <input
              type="file"
              id="image-upload"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
            {imagePreview && (
              <div className="mb-2 relative inline-block">
                <img src={imagePreview} alt="Preview" className="h-20 rounded-lg" />
                <Button
                  size="icon"
                  variant="destructive"
                  className="absolute -top-2 -right-2 h-6 w-6 rounded-full"
                  onClick={() => setImagePreview(null)}
                >
                  ×
                </Button>
              </div>
            )}
            <div className="relative">
              <div className="absolute left-3 bottom-3 flex gap-2 z-10 opacity-0 sm:opacity-100">
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  className="h-10 w-10 rounded-xl border-2 hover:bg-green-50 hover:border-green-500 hover:text-green-600 dark:hover:bg-green-950 dark:hover:border-green-500 dark:hover:text-green-400 transition-all"
                  onClick={() => document.getElementById('image-upload')?.click()}
                >
                  <ImagePlus className="h-5 w-5" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  className={cn(
                    "h-10 w-10 rounded-xl border-2 transition-all",
                    isRecording
                      ? "bg-red-500 border-red-500 text-white animate-pulse hover:bg-red-600"
                      : "hover:bg-blue-50 hover:border-blue-500 hover:text-blue-600 dark:hover:bg-blue-950 dark:hover:border-blue-500 dark:hover:text-blue-400"
                  )}
                  onClick={isRecording ? stopRecording : startRecording}
                  disabled={isLoading}
                >
                  <Mic className="h-5 w-5" />
                </Button>
              </div>
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about crops, diseases, farming practices..."
                className="min-h-[70px] w-full resize-none bg-background/80 backdrop-blur-sm border-2 border-border pl-4 sm:pl-28 pr-16 py-4 text-base placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-0 focus-visible:border-green-500 rounded-2xl transition-colors"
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
                className="absolute bottom-3 right-3 h-10 w-10 rounded-xl bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                <Send className="h-5 w-5" />
              </Button>
            </div>
            <div className="flex items-center justify-between mt-3 px-1">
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