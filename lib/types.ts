export interface Tool {
  id: string;
  name: string;
  description: string;
  icon: string;
  enabled: boolean;
}

export const AVAILABLE_TOOLS: Tool[] = [
  {
    id: 'web-search',
    name: 'Web Search',
    description: 'Search the web for information',
    icon: 'Search',
    enabled: true,
  },
  {
    id: 'code-interpreter',
    name: 'Code Interpreter',
    description: 'Execute Python code and analyze data',
    icon: 'Code',
    enabled: true,
  },
  {
    id: 'image-generation',
    name: 'Image Generation',
    description: 'Generate images from text descriptions',
    icon: 'Image',
    enabled: false,
  },
  {
    id: 'file-analysis',
    name: 'File Analysis',
    description: 'Analyze and extract information from files',
    icon: 'FileText',
    enabled: true,
  },
  {
    id: 'calculator',
    name: 'Calculator',
    description: 'Perform mathematical calculations',
    icon: 'Calculator',
    enabled: true,
  },
  {
    id: 'translation',
    name: 'Translation',
    description: 'Translate text between languages',
    icon: 'Languages',
    enabled: true,
  },
  {
    id: 'weather',
    name: 'Weather',
    description: 'Get current weather and forecasts',
    icon: 'Cloud',
    enabled: false,
  },
  {
    id: 'database',
    name: 'Database Query',
    description: 'Query and analyze database information',
    icon: 'Database',
    enabled: false,
  },
];