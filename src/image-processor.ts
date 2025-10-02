import fs from 'fs';
import path from 'path';
import https from 'https';
import http from 'http';
import { ImageData, ImageInput, ImageProcessingError } from './types.js';
import { Config } from './config.js';

export class ImageProcessor {
  private config = Config.getInstance();

  async processImage(input: ImageInput): Promise<ImageData> {
    if (input.path) {
      return await this.processImagePath(input.path);
    } else if (input.base64) {
      return await this.processImageBase64(input.base64);
    } else if (input.url) {
      return await this.processImageUrl(input.url);
    } else {
      throw new ImageProcessingError('No valid image input provided (path, base64, or url required)');
    }
  }

  private async processImagePath(imagePath: string): Promise<ImageData> {
    try {
      const resolvedPath = path.resolve(imagePath);
      
      if (!fs.existsSync(resolvedPath)) {
        throw new ImageProcessingError(`Image file not found: ${imagePath}`);
      }

      const stats = fs.statSync(resolvedPath);
      
      if (!this.config.validateImageSize(stats.size)) {
        throw new ImageProcessingError(
          `Image size ${(stats.size / 1024 / 1024).toFixed(2)}MB exceeds maximum allowed size of ${(this.config.getMaxImageSize() / 1024 / 1024).toFixed(2)}MB`
        );
      }

      const data = fs.readFileSync(resolvedPath);
      const format = this.getImageFormat(resolvedPath);
      
      if (!this.config.validateImageFormat(format)) {
        throw new ImageProcessingError(
          `Unsupported image format: ${format}. Supported formats: ${this.config.getSupportedFormats().join(', ')}`
        );
      }

      return {
        data,
        mimeType: this.getMimeType(format),
        size: stats.size,
        format
      };
    } catch (error) {
      if (error instanceof ImageProcessingError) {
        throw error;
      }
      throw new ImageProcessingError(`Failed to process image path: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private async processImageBase64(base64Data: string): Promise<ImageData> {
    try {
      // Remove data URL prefix if present
      const cleanBase64 = base64Data.replace(/^data:image\/[a-z]+;base64,/i, '');
      const data = Buffer.from(cleanBase64, 'base64');
      
      if (!this.config.validateImageSize(data.length)) {
        throw new ImageProcessingError(
          `Image size ${(data.length / 1024 / 1024).toFixed(2)}MB exceeds maximum allowed size of ${(this.config.getMaxImageSize() / 1024 / 1024).toFixed(2)}MB`
        );
      }

      const format = this.detectImageFormat(data);
      
      if (!this.config.validateImageFormat(format)) {
        throw new ImageProcessingError(
          `Unsupported image format: ${format}. Supported formats: ${this.config.getSupportedFormats().join(', ')}`
        );
      }

      return {
        data,
        mimeType: this.getMimeType(format),
        size: data.length,
        format
      };
    } catch (error) {
      if (error instanceof ImageProcessingError) {
        throw error;
      }
      throw new ImageProcessingError(`Failed to process base64 image: ${error instanceof Error ? error.message : 'Invalid base64 data'}`);
    }
  }

  private async processImageUrl(imageUrl: string): Promise<ImageData> {
    return new Promise((resolve, reject) => {
      try {
        const url = new URL(imageUrl);
        const protocol = url.protocol === 'https:' ? https : http;
        
        const request = protocol.get(imageUrl, (response) => {
          if (response.statusCode !== 200) {
            reject(new ImageProcessingError(`Failed to download image: HTTP ${response.statusCode}`));
            return;
          }

          const chunks: Buffer[] = [];
          let totalSize = 0;

          response.on('data', (chunk: Buffer) => {
            chunks.push(chunk);
            totalSize += chunk.length;

            // Check size limit during download
            if (totalSize > this.config.getMaxImageSize()) {
              request.destroy();
              reject(new ImageProcessingError(
                `Downloaded image size exceeds maximum allowed size of ${(this.config.getMaxImageSize() / 1024 / 1024).toFixed(2)}MB`
              ));
              return;
            }
          });

          response.on('end', () => {
            try {
              const data = Buffer.concat(chunks);
              const format = this.getImageFormatFromUrl(imageUrl) || this.detectImageFormat(data);
              
              if (!this.config.validateImageFormat(format)) {
                reject(new ImageProcessingError(
                  `Unsupported image format: ${format}. Supported formats: ${this.config.getSupportedFormats().join(', ')}`
                ));
                return;
              }

              resolve({
                data,
                mimeType: this.getMimeType(format),
                size: data.length,
                format
              });
            } catch (error) {
              reject(new ImageProcessingError(`Failed to process downloaded image: ${error instanceof Error ? error.message : 'Unknown error'}`));
            }
          });
        });

        request.on('error', (error) => {
          reject(new ImageProcessingError(`Failed to download image: ${error.message}`));
        });

        request.setTimeout(30000, () => {
          request.destroy();
          reject(new ImageProcessingError('Image download timeout (30 seconds)'));
        });
      } catch (error) {
        reject(new ImageProcessingError(`Invalid image URL: ${error instanceof Error ? error.message : 'Unknown error'}`));
      }
    });
  }

  private getImageFormat(filePath: string): string {
    const ext = path.extname(filePath).toLowerCase();
    const formatMap: { [key: string]: string } = {
      '.png': 'png',
      '.jpg': 'jpg',
      '.jpeg': 'jpeg',
      '.gif': 'gif',
      '.webp': 'webp',
      '.bmp': 'bmp'
    };
    return formatMap[ext] || 'unknown';
  }

  private getImageFormatFromUrl(url: string): string | null {
    try {
      const urlPath = new URL(url).pathname;
      return this.getImageFormat(urlPath);
    } catch {
      return null;
    }
  }

  private detectImageFormat(data: Buffer): string {
    // Check magic numbers
    if (data.length >= 8) {
      // PNG
      if (data[0] === 0x89 && data[1] === 0x50 && data[2] === 0x4E && data[3] === 0x47) {
        return 'png';
      }
      // JPEG
      if (data[0] === 0xFF && data[1] === 0xD8 && data[2] === 0xFF) {
        return 'jpeg';
      }
      // GIF
      if (data[0] === 0x47 && data[1] === 0x49 && data[2] === 0x46) {
        return 'gif';
      }
      // WebP
      if (data[8] === 0x57 && data[9] === 0x45 && data[10] === 0x42 && data[11] === 0x50) {
        return 'webp';
      }
      // BMP
      if (data[0] === 0x42 && data[1] === 0x4D) {
        return 'bmp';
      }
    }
    return 'unknown';
  }

  private getMimeType(format: string): string {
    const mimeTypeMap: { [key: string]: string } = {
      'png': 'image/png',
      'jpg': 'image/jpeg',
      'jpeg': 'image/jpeg',
      'gif': 'image/gif',
      'webp': 'image/webp',
      'bmp': 'image/bmp'
    };
    return mimeTypeMap[format] || 'application/octet-stream';
  }

  imageToBase64(imageData: ImageData): string {
    return `data:${imageData.mimeType};base64,${imageData.data.toString('base64')}`;
  }
}
