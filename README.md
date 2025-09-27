# GenAI Chat App

A modern AI-powered chat application with support for both OpenAI and Google Gemini models. Built with Next.js, TypeScript, Vercel AI SDK, and shadcn/ui components.

## Features

- **Multi-Provider Support**: Seamlessly switch between OpenAI (GPT-4, GPT-3.5) and Google Gemini models
- **Dark Mode UI**: Fully dark-themed interface using shadcn/ui components
- **Side Drawer Menu**: Easy access to model selection and tool configuration
- **Tool Integration**: Extensible tool system for enhanced AI capabilities
- **Real-time Streaming**: Stream responses from AI models for better UX
- **Markdown Support**: Rich text formatting in AI responses

## Prerequisites

- Node.js 18+ and npm
- OpenAI API key (for OpenAI models)
- Google Gemini API key (for Google models)

## Setup Instructions

1. **Navigate to the project directory:**
   ```bash
   cd genai-chat-app
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure API Keys:**

   Edit the `.env.local` file and add your API keys:
   ```env
   OPENAI_API_KEY=your_openai_api_key_here
   GOOGLE_GENERATIVE_AI_API_KEY=your_google_gemini_api_key_here
   ```

   You can obtain these keys from:
   - OpenAI: https://platform.openai.com/api-keys
   - Google AI Studio: https://aistudio.google.com/app/apikey

4. **Run the development server:**
   ```bash
   npm run dev
   ```

5. **Open your browser:**
   Navigate to [http://localhost:3000](http://localhost:3000)

## Usage

1. **Select AI Model**: Click the menu button (☰) in the top-left corner to open the sidebar and choose your preferred AI model (OpenAI or Google Gemini)

2. **Configure Tools**: In the sidebar, enable or disable various tools that the AI can use

3. **Start Chatting**: Type your message in the input field at the bottom and press Enter or click Send

4. **Switch Models**: You can switch between models at any time from the sidebar - the chat history is preserved

## Available Models

### OpenAI
- GPT-4o
- GPT-4o Mini
- GPT-4 Turbo
- GPT-3.5 Turbo

### Google Gemini
- Gemini 2.0 Flash
- Gemini 1.5 Pro
- Gemini 1.5 Flash

## Project Structure

```
genai-chat-app/
├── app/
│   ├── api/
│   │   └── chat/         # API route for chat functionality
│   ├── layout.tsx        # Root layout with theme provider
│   └── page.tsx          # Main chat page
├── components/
│   ├── chat/             # Chat UI components
│   │   ├── chat-interface.tsx
│   │   ├── chat-input.tsx
│   │   └── message.tsx
│   ├── ui/               # shadcn/ui components
│   ├── sidebar.tsx       # Side drawer with settings
│   └── theme-provider.tsx # Dark mode provider
├── lib/
│   ├── ai-providers.ts   # AI model configuration
│   ├── types.ts          # TypeScript types
│   └── utils.ts          # Utility functions
└── .env.local            # Environment variables
```

## Technologies Used

- **Next.js 15**: React framework with App Router
- **TypeScript**: Type-safe development
- **Vercel AI SDK**: Unified interface for AI providers
- **shadcn/ui**: Beautiful, customizable UI components
- **Tailwind CSS v4**: Utility-first CSS framework
- **Lucide Icons**: Icon library

## Customization

### Adding New Models
Edit `lib/ai-providers.ts` to add new models from supported providers.

### Modifying Tools
Edit `lib/types.ts` to add or modify available tools in the sidebar.

### Styling
The app uses Tailwind CSS v4 and shadcn/ui. Modify the theme in `app/globals.css` or individual components.

## Building for Production

```bash
npm run build
npm run start
```

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme).

Check out the [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## License

MIT
