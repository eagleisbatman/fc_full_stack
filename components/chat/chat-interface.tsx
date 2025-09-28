'use client';

import { useState, FormEvent, useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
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
  MicOff,
  Leaf,
  Sprout,
  CloudRain,
  Bug,
  Droplets,
  Menu,
  X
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
import { LocationPermissionPopup } from '@/components/location-permission-popup';
import { VoiceWaveform } from '@/components/chat/voice-waveform';
import { toast } from 'sonner';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export function ChatInterface() {
  const [selectedModel, setSelectedModel] = useState('gpt-4o-mini');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const [enabledTools, setEnabledTools] = useState<string[]>(
    AVAILABLE_TOOLS.filter((tool) => tool.enabled).map((tool) => tool.id)
  );
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [showVoiceInput, setShowVoiceInput] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTranscript, setRecordingTranscript] = useState('');
  const [audioAnalyser, setAudioAnalyser] = useState<AnalyserNode | null>(null);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [analyzingImage, setAnalyzingImage] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showLocationPopup, setShowLocationPopup] = useState(false);
  const [userLocation, setUserLocation] = useState<{
    name: string;
    latitude: number;
    longitude: number;
  } | null>(null);

  const currentModel = AI_MODELS.find((m) => m.id === selectedModel);

  // Auto-scroll to bottom when messages change
  const scrollToBottom = () => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Check for saved location on mount
  useEffect(() => {
    const checkLocation = async () => {
      try {
        const response = await fetch('/api/location');
        if (response.ok) {
          const data = await response.json();
          if (data.hasLocation) {
            setUserLocation(data.location);
          }
        }
      } catch (error) {
        console.error('Error checking location:', error);
      }
    };

    checkLocation();
  }, []);

  // Detect when user asks about weather
  const checkForWeatherQuery = (text: string) => {
    const weatherKeywords = ['weather', 'climate', 'temperature', 'rain', 'forecast', 'humid'];
    const hasWeatherKeyword = weatherKeywords.some(keyword =>
      text.toLowerCase().includes(keyword)
    );

    // If weather query detected and no location saved, show popup
    if (hasWeatherKeyword && !userLocation) {
      setShowLocationPopup(true);
      return true;
    }
    return false;
  };

  // Handle location detection
  const handleLocationDetected = (location: {
    name: string;
    latitude: number;
    longitude: number;
  }) => {
    setUserLocation(location);
    toast.success(`Location set to ${location.name}`);
  };

  // T034: Handle voice transcription
  const handleVoiceTranscription = (text: string) => {
    setInput(text);
    setRecordingTranscript('');
    setIsRecording(false);
  };

  const toggleRecording = () => {
    if (!isRecording) {
      startRecording();
    } else {
      stopRecording();
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      // Set up audio analyser for waveform
      const audioContext = new AudioContext();
      const analyser = audioContext.createAnalyser();
      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);
      analyser.fftSize = 256;
      setAudioAnalyser(analyser);

      const mediaRecorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(chunks, { type: 'audio/webm' });
        setIsTranscribing(true);
        setIsRecording(false);
        // Clean up audio resources
        stream.getTracks().forEach(track => track.stop());
        audioContext.close();
        setAudioAnalyser(null);
        // Call transcribe and let it handle the state
        await transcribeAudio(audioBlob);
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTranscript('');

      // Store recorder reference
      (window as any).currentRecorder = mediaRecorder;
      (window as any).audioContext = audioContext;
    } catch (error) {
      console.error('Error accessing microphone:', error);
      toast.error('Unable to access microphone');
    }
  };

  const stopRecording = () => {
    const recorder = (window as any).currentRecorder;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
      (window as any).currentRecorder = null;
    }
    // setIsRecording(false) is handled in onstop callback
  };

  const transcribeAudio = async (audioBlob: Blob) => {
    try {
      console.log('Starting transcription, blob size:', audioBlob.size);
      const formData = new FormData();
      formData.append('audio', audioBlob);

      const response = await fetch('/api/voice/transcribe', {
        method: 'POST',
        body: formData,
      });

      console.log('Transcription response status:', response.status);
      const result = await response.json();
      console.log('Transcription result:', result);

      if (result.text) {
        console.log('Setting input to:', result.text);
        // Show the transcribed text briefly in the waveform
        setRecordingTranscript(result.text);

        // After a brief delay, close the waveform and set the input
        setTimeout(() => {
          setInput(result.text);
          setRecordingTranscript('');
          setIsTranscribing(false);
        }, 800);
      } else if (result.error) {
        console.error('Transcription API error:', result.error);
        toast.error(result.error.message || 'Failed to transcribe audio');
        setIsTranscribing(false);
        setRecordingTranscript('');
      }
    } catch (error) {
      console.error('Transcription error:', error);
      toast.error('Failed to transcribe audio');
      setIsTranscribing(false);
      setRecordingTranscript('');
    }
  };

  // T035: Image analysis handlers
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check if current model is Gemini
    if (!selectedModel.includes('gemini')) {
      setErrorMessage('Image analysis requires a Gemini model. Please select a Gemini model from the dropdown.');
      // Clear error after 5 seconds
      setTimeout(() => setErrorMessage(null), 5000);
      // Reset file input
      e.target.value = '';
      return;
    }

    // Store file and preview image
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      setImagePreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);

    // Reset file input so same file can be selected again
    e.target.value = '';
  };

  const clearImage = () => {
    setImagePreview(null);
    setImageFile(null);
    // Reset the file input
    const fileInput = document.getElementById('image-upload') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if ((!input.trim() && !imageFile) || isLoading) return;

    // Check for weather query and show location popup if needed
    checkForWeatherQuery(input);

    // Prepare message content
    let messageContent = input;
    let imageData = null;

    // If there's an image, convert it to base64
    if (imageFile) {
      const reader = new FileReader();
      imageData = await new Promise<string>((resolve) => {
        reader.onload = (e) => resolve(e.target?.result as string);
        reader.readAsDataURL(imageFile);
      });

      // If no text query, add a default prompt for agricultural analysis
      if (!input.trim()) {
        messageContent = "Please analyze this image for agricultural issues including diseases, pests, nutrient deficiencies, and overall plant health. Provide specific recommendations for treatment.";
      }
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: messageContent,
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    clearImage();
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, userMessage],
          modelId: selectedModel,
          location: userLocation, // Pass user location if available
          image: imageData, // Pass image data if available
        }),
      });

      if (!response.ok) throw new Error('Failed to get response');

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let assistantMessage = '';
      const assistantId = Date.now().toString();

      if (reader) {
        // Add initial empty message to show something is happening
        setMessages(prev => [...prev, {
          id: assistantId,
          role: 'assistant',
          content: '',
        }]);

        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          buffer += chunk;

          // Process complete chunks (may have multiple chunks in buffer)
          assistantMessage = buffer;

          // Update the message with whatever we have so far
          setMessages(prev => {
            const newMessages = [...prev];
            const lastMessage = newMessages[newMessages.length - 1];

            if (lastMessage?.role === 'assistant' && lastMessage.id === assistantId) {
              lastMessage.content = assistantMessage;
            }
            return newMessages;
          });
        }

        // Final decode to ensure we get any remaining bytes
        const finalChunk = decoder.decode();
        if (finalChunk) {
          assistantMessage += finalChunk;

          setMessages(prev => {
            const newMessages = [...prev];
            const lastMessage = newMessages[newMessages.length - 1];
            if (lastMessage?.role === 'assistant' && lastMessage.id === assistantId) {
              lastMessage.content = assistantMessage;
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
    <div className="flex h-screen bg-gradient-to-b from-background to-muted/20 overflow-hidden">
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
        <div className="flex-1 overflow-y-auto p-3">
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
        </div>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-border/50">
          <SettingsModal />
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border/50 bg-card/30 backdrop-blur-sm flex-shrink-0">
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
        <div ref={messagesContainerRef} className="flex-1 overflow-y-auto scroll-smooth">
          <div className="max-w-4xl mx-auto px-4 pt-8 pb-6">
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
              <div className="">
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
                {/* Invisible element to maintain scroll position */}
                <div ref={messagesEndRef} className="h-4" />
              </div>
            )}
          </div>
        </div>

        {/* Input Area - Always at bottom */}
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
              <div className="mb-3 p-3 bg-muted/50 rounded-xl border border-border">
                <div className="flex items-start gap-3">
                  <div className="relative">
                    <img src={imagePreview} alt="Preview" className="h-20 w-20 object-cover rounded-lg" />
                    <Badge className="absolute -bottom-1 -right-1 text-xs px-1.5 bg-green-600 text-white">
                      {imageFile?.type.split('/')[1]?.toUpperCase() || 'IMG'}
                    </Badge>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium mb-1">Image attached</p>
                    <p className="text-xs text-muted-foreground">
                      {imageFile?.name || 'Ready for agricultural analysis'}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Add a question or send for automatic diagnosis
                    </p>
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 hover:bg-destructive/10 hover:text-destructive"
                    onClick={clearImage}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
            {errorMessage && (
              <div className="mb-2 px-4 py-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                <p className="text-sm text-red-600 dark:text-red-400">{errorMessage}</p>
              </div>
            )}
            {(isRecording || isTranscribing) ? (
              <VoiceWaveform
                analyser={audioAnalyser}
                isRecording={isRecording}
                isTranscribing={isTranscribing}
                onStop={stopRecording}
                transcript={recordingTranscript}
              />
            ) : (
              <div className="relative">
                <div className="absolute left-3 bottom-3 flex gap-2 z-10">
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
                    className="h-10 w-10 rounded-xl border-2 hover:bg-blue-50 hover:border-blue-500 hover:text-blue-600 dark:hover:bg-blue-950 dark:hover:border-blue-500 dark:hover:text-blue-400 transition-all"
                    onClick={toggleRecording}
                    disabled={isLoading}
                  >
                    <Mic className="h-5 w-5" />
                  </Button>
                </div>
                <Textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about crops, diseases, farming practices..."
                  className="min-h-[70px] w-full resize-none bg-background/80 backdrop-blur-sm border-2 pl-28 pr-16 py-4 text-base placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-0 rounded-2xl transition-all border-border focus-visible:border-green-500"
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
                  disabled={isLoading || (!input.trim() && !imageFile)}
                  className="absolute bottom-3 right-3 h-10 w-10 rounded-xl bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  <Send className="h-5 w-5" />
                </Button>
              </div>
            )}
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

      {/* Location Permission Popup */}
      <LocationPermissionPopup
        open={showLocationPopup}
        onClose={() => setShowLocationPopup(false)}
        onLocationDetected={handleLocationDetected}
      />
    </div>
  );
}