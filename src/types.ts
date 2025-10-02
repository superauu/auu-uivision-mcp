import { z } from "zod";

// UI Analysis tool input schema
export const AnalyzeUIScreenshotInputSchema = z.object({
  image_path: z.string().optional().describe("Path to the image file to analyze"),
  image_base64: z.string().optional().describe("Base64 encoded image data"),
  image_url: z.string().optional().describe("URL of the image to analyze"),
  prompt: z.string().optional().describe("Custom prompt for the analysis (optional)"),
  model: z.string().optional().describe("Gemini model to use (e.g., gemini-2.0-flash, gemini-1.5-pro)")
});

export type AnalyzeUIScreenshotInput = z.infer<typeof AnalyzeUIScreenshotInputSchema>;

// UI Analysis result schema
export interface UIAnalysisResult {
  description: string;
  elements: UIElement[];
  layout: LayoutInfo;
  functionality: string[];
  accessibility: AccessibilityInfo;
}

export interface UIElement {
  type: string;
  description: string;
  position?: {
    x: number;
    y: number;
    width?: number;
    height?: number;
  };
  text?: string;
  color?: string;
  interactive?: boolean;
}

export interface LayoutInfo {
  structure: string;
  organization: string;
  responsiveness: string;
  visualHierarchy: string;
}

export interface AccessibilityInfo {
  colorContrast: string;
  textReadability: string;
  navigationClarity: string;
  altTextStatus: string;
}

// Environment configuration schema
export interface EnvironmentConfig {
  geminiApiKey: string;
  defaultModel: string;
  maxImageSize: number;
  supportedFormats: string[];
}

// Image processing types
export interface ImageData {
  data: Buffer;
  mimeType: string;
  size: number;
  format: string;
}

export type ImageInput = {
  path?: string;
  base64?: string;
  url?: string;
};

// Error types
export class UIAnalysisError extends Error {
  constructor(
    message: string,
    public code: string,
    public details?: any
  ) {
    super(message);
    this.name = 'UIAnalysisError';
  }
}

export class ImageProcessingError extends UIAnalysisError {
  constructor(message: string, details?: any) {
    super(message, 'IMAGE_PROCESSING_ERROR', details);
    this.name = 'ImageProcessingError';
  }
}

export class GeminiAPIError extends UIAnalysisError {
  constructor(message: string, details?: any) {
    super(message, 'GEMINI_API_ERROR', details);
    this.name = 'GeminiAPIError';
  }
}
