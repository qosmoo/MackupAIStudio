export enum AppTab {
  MOCKUP = 'mockup',
  EDITOR = 'editor',
  GENERATOR = 'generator',
}

export enum ImageSize {
  SIZE_1K = '1K',
  SIZE_2K = '2K',
  SIZE_4K = '4K',
}

export interface GeneratedImage {
  url: string;
  timestamp: number;
}

// Declare the AI Studio global interface
declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }
}
