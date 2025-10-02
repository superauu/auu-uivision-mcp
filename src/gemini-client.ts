import { GoogleGenerativeAI, GenerativeModel } from '@google/generative-ai';
import { Config } from './config.js';
import { ImageData, UIAnalysisResult, GeminiAPIError } from './types.js';

export class GeminiClient {
  private config = Config.getInstance();
  private client: GoogleGenerativeAI;
  private model: GenerativeModel;

  constructor() {
    this.client = new GoogleGenerativeAI(this.config.getGeminiApiKey());
    this.model = this.client.getGenerativeModel({ 
      model: this.config.getDefaultModel() 
    });
  }

  async analyzeUIImage(
    imageData: ImageData, 
    customPrompt?: string,
    modelName?: string
  ): Promise<UIAnalysisResult> {
    try {
      // Determine which model to use
      // Priority: request parameter > environment variable > hardcoded default
      const modelToUse = modelName || this.config.getDefaultModel();
      
      // Always create a fresh model instance to ensure we use the correct model
      const model = this.client.getGenerativeModel({ model: modelToUse });

      const prompt = customPrompt || this.getDefaultUIPrompt();
      
      const result = await model.generateContent([
        prompt,
        {
          inlineData: {
            data: imageData.data.toString('base64'),
            mimeType: imageData.mimeType
          }
        }
      ]);

      const response = result.response;
      const text = response.text();

      if (!text) {
        throw new GeminiAPIError('Empty response from Gemini API');
      }

      // Parse the structured response
      return this.parseResponse(text);
    } catch (error) {
      if (error instanceof GeminiAPIError) {
        throw error;
      }
      
      // Handle specific Google AI errors
      if (error instanceof Error) {
        if (error.message.includes('quota') || error.message.includes('limit')) {
          throw new GeminiAPIError('API quota exceeded or rate limit reached', error);
        }
        if (error.message.includes('invalid') || error.message.includes('malformed')) {
          throw new GeminiAPIError('Invalid request to Gemini API', error);
        }
        if (error.message.includes('unauthorized') || error.message.includes('authentication')) {
          throw new GeminiAPIError('Invalid API key or authentication failed', error);
        }
      }
      
      throw new GeminiAPIError(
        `Failed to analyze image with Gemini API: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error
      );
    }
  }

  private getDefaultUIPrompt(): string {
    return `Analyze this software user interface screenshot and provide a detailed, structured description. Focus on:

1. **Overall Description**: What type of application or interface is this? What is its primary purpose?

2. **UI Elements**: Identify and describe all visible interactive elements such as:
   - Buttons and their labels/functions
   - Input fields, forms, and their purposes
   - Navigation elements (menus, tabs, breadcrumbs)
   - Text content, labels, and instructions
   - Icons and their meanings
   - Status indicators, progress bars, or notifications

3. **Layout & Structure**: 
   - Overall layout pattern (grid, list, card-based, etc.)
   - Visual hierarchy and organization
   - Spacing and grouping of elements
   - Responsive design considerations

4. **Functionality**: 
   - What actions can a user perform?
   - What is the likely workflow or user journey?
   - Any special features or unique interactions?

5. **Accessibility**:
   - Color contrast and readability
   - Text size and clarity
   - Navigation clarity for users with disabilities

Please provide your response in a structured format that would be useful for documentation, testing, or accessibility analysis.`;
  }

  private parseResponse(text: string): UIAnalysisResult {
    try {
      // Try to parse JSON response if the model returns structured data
      if (text.trim().startsWith('{') || text.trim().startsWith('[')) {
        const parsed = JSON.parse(text);
        return this.normalizeResult(parsed);
      }

      // Parse natural language response into structured format
      return this.parseNaturalLanguageResponse(text);
    } catch (error) {
      // If parsing fails, return a basic structured response
      return {
        description: text,
        elements: [],
        layout: {
          structure: 'Unable to determine',
          organization: text,
          responsiveness: 'Not analyzed',
          visualHierarchy: 'Not analyzed'
        },
        functionality: [],
        accessibility: {
          colorContrast: 'Not analyzed',
          textReadability: 'Not analyzed',
          navigationClarity: 'Not analyzed',
          altTextStatus: 'Not analyzed'
        }
      };
    }
  }

  private normalizeResult(data: any): UIAnalysisResult {
    return {
      description: data.description || data.overview || 'No description available',
      elements: Array.isArray(data.elements) ? data.elements : [],
      layout: {
        structure: data.layout?.structure || data.structure || 'Not specified',
        organization: data.layout?.organization || data.organization || 'Not specified',
        responsiveness: data.layout?.responsiveness || data.responsiveness || 'Not analyzed',
        visualHierarchy: data.layout?.visualHierarchy || data.visualHierarchy || 'Not analyzed'
      },
      functionality: Array.isArray(data.functionality) ? data.functionality : 
                     (typeof data.functionality === 'string' ? [data.functionality] : []),
      accessibility: {
        colorContrast: data.accessibility?.colorContrast || data.colorContrast || 'Not analyzed',
        textReadability: data.accessibility?.textReadability || data.textReadability || 'Not analyzed',
        navigationClarity: data.accessibility?.navigationClarity || data.navigationClarity || 'Not analyzed',
        altTextStatus: data.accessibility?.altTextStatus || data.altTextStatus || 'Not analyzed'
      }
    };
  }

  private parseNaturalLanguageResponse(text: string): UIAnalysisResult {
    const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);
    
    const result: UIAnalysisResult = {
      description: '',
      elements: [],
      layout: {
        structure: 'Not specified',
        organization: 'Not specified',
        responsiveness: 'Not analyzed',
        visualHierarchy: 'Not analyzed'
      },
      functionality: [],
      accessibility: {
        colorContrast: 'Not analyzed',
        textReadability: 'Not analyzed',
        navigationClarity: 'Not analyzed',
        altTextStatus: 'Not analyzed'
      }
    };

    let currentSection = 'description';
    
    for (const line of lines) {
      // Identify sections
      if (line.toLowerCase().includes('overall') || line.toLowerCase().includes('description')) {
        currentSection = 'description';
        continue;
      } else if (line.toLowerCase().includes('elements') || line.toLowerCase().includes('components')) {
        currentSection = 'elements';
        continue;
      } else if (line.toLowerCase().includes('layout') || line.toLowerCase().includes('structure')) {
        currentSection = 'layout';
        continue;
      } else if (line.toLowerCase().includes('functionality') || line.toLowerCase().includes('actions')) {
        currentSection = 'functionality';
        continue;
      } else if (line.toLowerCase().includes('accessibility')) {
        currentSection = 'accessibility';
        continue;
      }

      // Parse content based on current section
      switch (currentSection) {
        case 'description':
          if (result.description) {
            result.description += ' ' + line;
          } else {
            result.description = line;
          }
          break;
          
        case 'elements':
          if (line.includes('-') || line.includes('•') || /^\d+\./.test(line)) {
            const cleanLine = line.replace(/^[-•\d.\s]+/, '');
            result.elements.push({
              type: 'unknown',
              description: cleanLine,
              interactive: cleanLine.toLowerCase().includes('button') || 
                         cleanLine.toLowerCase().includes('click') ||
                         cleanLine.toLowerCase().includes('input')
            });
          }
          break;
          
        case 'layout':
          if (line.toLowerCase().includes('grid')) {
            result.layout.structure = 'Grid layout';
          } else if (line.toLowerCase().includes('list')) {
            result.layout.structure = 'List layout';
          } else if (line.toLowerCase().includes('card')) {
            result.layout.structure = 'Card-based layout';
          }
          result.layout.organization += ' ' + line;
          break;
          
        case 'functionality':
          if (line.includes('-') || line.includes('•') || /^\d+\./.test(line)) {
            const cleanLine = line.replace(/^[-•\d.\s]+/, '');
            result.functionality.push(cleanLine);
          }
          break;
          
        case 'accessibility':
          if (line.toLowerCase().includes('contrast')) {
            result.accessibility.colorContrast = line;
          } else if (line.toLowerCase().includes('text') || line.toLowerCase().includes('readability')) {
            result.accessibility.textReadability = line;
          } else if (line.toLowerCase().includes('navigation')) {
            result.accessibility.navigationClarity = line;
          }
          break;
      }
    }

    // Clean up empty sections
    if (!result.description) {
      result.description = text.substring(0, Math.min(200, text.length)) + '...';
    }

    return result;
  }

  async testConnection(): Promise<boolean> {
    try {
      // Test with a simple text generation
      const result = await this.model.generateContent('Hello, can you respond with "Connection successful"?');
      const response = result.response;
      return response.text().toLowerCase().includes('successful');
    } catch (error) {
      throw new GeminiAPIError(`Failed to connect to Gemini API: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}
