import { EnvironmentConfig, UIAnalysisError } from './types.js';

export class Config {
  private static instance: Config;
  private config: EnvironmentConfig;

  private constructor() {
    this.config = this.loadConfig();
  }

  public static getInstance(): Config {
    if (!Config.instance) {
      Config.instance = new Config();
    }
    return Config.instance;
  }

  private loadConfig(): EnvironmentConfig {
    const geminiApiKey = process.env.GEMINI_API_KEY;
    
    if (!geminiApiKey) {
      throw new UIAnalysisError(
        'GEMINI_API_KEY environment variable is required. Please set it before running the server.\n' +
        'Example:\n' +
        '  export GEMINI_API_KEY=your_api_key_here\n' +
        '  npx auu-uivision-mcp\n\n' +
        'Or for Windows:\n' +
        '  set GEMINI_API_KEY=your_api_key_here\n' +
        '  npx auu-uivision-mcp',
        'MISSING_API_KEY'
      );
    }

    return {
      geminiApiKey,
      defaultModel: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
      maxImageSize: parseInt(process.env.MAX_IMAGE_SIZE || '10485760'), // 10MB default
      supportedFormats: (process.env.SUPPORTED_FORMATS || 'png,jpg,jpeg,gif,webp,bmp').split(',')
    };
  }

  public getConfig(): EnvironmentConfig {
    return this.config;
  }

  public getGeminiApiKey(): string {
    return this.config.geminiApiKey;
  }

  public getDefaultModel(): string {
    return this.config.defaultModel;
  }

  public getMaxImageSize(): number {
    return this.config.maxImageSize;
  }

  public getSupportedFormats(): string[] {
    return this.config.supportedFormats;
  }

  public validateImageFormat(format: string): boolean {
    return this.config.supportedFormats.includes(format.toLowerCase());
  }

  public validateImageSize(size: number): boolean {
    return size <= this.config.maxImageSize;
  }
}
