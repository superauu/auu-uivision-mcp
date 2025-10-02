#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ErrorCode,
  ListToolsRequestSchema,
  McpError,
} from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';

import { AnalyzeUIScreenshotInputSchema } from './types.js';
import { ImageProcessor } from './image-processor.js';
import { GeminiClient } from './gemini-client.js';
import { Config } from './config.js';

class UIAnalyzerServer {
  private server: Server;
  private imageProcessor: ImageProcessor;
  private geminiClient: GeminiClient;

  constructor() {
    this.server = new Server(
      {
        name: 'auu-uivision-mcp',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.imageProcessor = new ImageProcessor();
    this.geminiClient = new GeminiClient();

    this.setupToolHandlers();
  }

  private setupToolHandlers(): void {
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return {
        tools: [
          {
            name: 'analyze_ui_screenshot',
            description: 'Analyze a software UI screenshot and provide detailed description of interface elements, layout, functionality, and accessibility information using Google Gemini AI vision capabilities.',
            inputSchema: {
              type: 'object',
              properties: {
                image_path: {
                  type: 'string',
                  description: 'Local file path to the screenshot image to analyze'
                },
                image_base64: {
                  type: 'string',
                  description: 'Base64 encoded image data (with or without data URL prefix)'
                },
                image_url: {
                  type: 'string',
                  description: 'URL of the image to analyze (HTTP/HTTPS)'
                },
                prompt: {
                  type: 'string',
                  description: 'Custom prompt for the analysis (optional, uses default UI analysis prompt if not provided)'
                },
                model: {
                  type: 'string',
                  description: 'Gemini model to use (e.g., gemini-2.0-flash, gemini-1.5-pro, gemini-1.5-flash)'
                }
              },
              anyOf: [
                { required: ['image_path'] },
                { required: ['image_base64'] },
                { required: ['image_url'] }
              ]
            }
          }
        ]
      };
    });

    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      if (request.params.name === 'analyze_ui_screenshot') {
        try {
          const input = AnalyzeUIScreenshotInputSchema.parse(request.params.arguments);
          
          // Validate that at least one image input is provided
          if (!input.image_path && !input.image_base64 && !input.image_url) {
            throw new McpError(
              ErrorCode.InvalidParams,
              'Must provide exactly one of: image_path, image_base64, or image_url'
            );
          }

          // Process the image
          const imageData = await this.imageProcessor.processImage({
            path: input.image_path,
            base64: input.image_base64,
            url: input.image_url
          });

          // Analyze with Gemini
          const result = await this.geminiClient.analyzeUIImage(
            imageData,
            input.prompt,
            input.model
          );

          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(result, null, 2)
              }
            ]
          };
        } catch (error) {
          if (error instanceof z.ZodError) {
            throw new McpError(
              ErrorCode.InvalidParams,
              `Invalid input parameters: ${error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ')}`
            );
          }

          if (error && typeof error === 'object' && 'code' in error) {
            const mcpError = error as any;
            if (mcpError.code === 'MISSING_API_KEY') {
              throw new McpError(
                ErrorCode.InternalError,
                'GEMINI_API_KEY environment variable is required. Please set it and restart the server.'
              );
            }
            if (mcpError.code === 'IMAGE_PROCESSING_ERROR') {
              throw new McpError(
                ErrorCode.InvalidParams,
                `Image processing error: ${mcpError.message}`
              );
            }
            if (mcpError.code === 'GEMINI_API_ERROR') {
              throw new McpError(
                ErrorCode.InternalError,
                `Gemini API error: ${mcpError.message}`
              );
            }
          }

          const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
          throw new McpError(
            ErrorCode.InternalError,
            `Failed to analyze UI screenshot: ${errorMessage}`
          );
        }
      }

      throw new McpError(
        ErrorCode.MethodNotFound,
        `Unknown tool: ${request.params.name}`
      );
    });
  }

  async run(): Promise<void> {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('UI Vision Analyzer MCP server running on stdio');
    console.error('Server is waiting for MCP requests...');
    
    // Keep the server running indefinitely
    return new Promise((resolve, reject) => {
      // Keep the process alive by waiting forever
      // This Promise will never resolve, keeping the server running
      const keepAlive = () => {
        setTimeout(keepAlive, 1000);
      };
      keepAlive();
      
      // Handle process termination
      process.on('SIGINT', () => {
        console.error('Received SIGINT, shutting down gracefully...');
        resolve();
      });
      
      process.on('SIGTERM', () => {
        console.error('Received SIGTERM, shutting down gracefully...');
        resolve();
      });
    });
  }
}

// Error handling for uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('Uncaught exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Start the server
async function main() {
  try {
    // Validate configuration on startup
    const config = Config.getInstance();
    console.error(`UI Vision Analyzer MCP server v1.0.0`);
    console.error(`Using Gemini model: ${config.getDefaultModel()}`);
    console.error(`Max image size: ${(config.getMaxImageSize() / 1024 / 1024).toFixed(2)}MB`);
    console.error(`Supported formats: ${config.getSupportedFormats().join(', ')}`);

    // Test Gemini connection
    try {
      const client = new GeminiClient();
      await client.testConnection();
      console.error('✓ Successfully connected to Gemini API');
    } catch (error) {
      console.error('✗ Failed to connect to Gemini API:', error instanceof Error ? error.message : 'Unknown error');
      console.error('Please check your GEMINI_API_KEY environment variable');
      process.exit(1);
    }

    const server = new UIAnalyzerServer();
    await server.run();
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Export the server class for external use
export { UIAnalyzerServer };

// Only run if this file is executed directly
// More flexible check for different environments
const isMainModule = import.meta.url === `file://${process.argv[1]}` || 
                    import.meta.url.endsWith(process.argv[1]) ||
                    process.argv[1].endsWith('index.js') ||
                    import.meta.url.includes(process.argv[1].replace(/\\/g, '/'));

if (isMainModule) {
  main();
}
