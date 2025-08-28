import { URLPreviewRequest, URLPreviewResponse, ErrorResponse } from '../types';
import { URLValidationService } from './urlValidation';
import { HTMLFetcherService } from './htmlFetcher';
import { MetadataExtractorService } from './metadataExtractor';

export class URLPreviewService {
  static async generatePreview(request: URLPreviewRequest): Promise<URLPreviewResponse | ErrorResponse> {
    try {
      // Step 1: Validate and normalize URL
      const validationResult = URLValidationService.validateURL(request.url);
      if (!validationResult.isValid) {
        return {
          error: validationResult.error || 'Invalid URL',
          code: 'INVALID_URL',
        };
      }

      const normalizedUrl = URLValidationService.normalizeURL(request.url);

      // Step 2: Fetch HTML content
      const htmlResult = await HTMLFetcherService.fetchHTMLWithRetry(normalizedUrl);
      
      // Log HTML size for debugging
      console.log(`Fetched HTML for ${normalizedUrl}: ${htmlResult.size.toFixed(2)}KB`);
      
      // Step 3: Extract metadata
      const metadata = MetadataExtractorService.extractMetadata(htmlResult.html, htmlResult.finalUrl);

      // Step 4: Build response
      const response: URLPreviewResponse = {
        title: metadata.title,
        image: metadata.image,
        price: metadata.price,
        currency: metadata.currency || 'INR',
        siteName: metadata.siteName,
        sourceUrl: htmlResult.finalUrl,
        description: metadata.description,
      };

      return response;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      
      // Determine error code based on error type
      let errorCode = 'UNKNOWN_ERROR';
      if (errorMessage.includes('timeout')) {
        errorCode = 'TIMEOUT';
      } else if (errorMessage.includes('Content-Type')) {
        errorCode = 'INVALID_CONTENT_TYPE';
      } else if (errorMessage.includes('size')) {
        errorCode = 'CONTENT_TOO_LARGE';
      } else if (errorMessage.includes('HTTP')) {
        errorCode = 'HTTP_ERROR';
      } else if (errorMessage.includes('Network error')) {
        errorCode = 'NETWORK_ERROR';
      }

      // Provide more helpful error messages for size issues
      let details = 'Failed to generate URL preview';
      if (errorCode === 'CONTENT_TOO_LARGE') {
        details = 'The webpage is very large and may take longer to process. Try again or use a different URL.';
      } else if (errorCode === 'TIMEOUT') {
        details = 'The webpage took too long to load. Try again or use a different URL.';
      }

      return {
        error: errorMessage,
        code: errorCode,
        details: details,
      };
    }
  }

  static async generatePreviewWithFallback(request: URLPreviewRequest): Promise<URLPreviewResponse> {
    try {
      const result = await this.generatePreview(request);
      
      if ('error' in result) {
        // Return fallback response
        return {
          title: 'Preview Unavailable',
          siteName: 'Unknown Site',
          sourceUrl: request.url,
          description: 'Unable to generate preview for this URL',
        };
      }
      
      return result;
    } catch {
      // Ultimate fallback
      return {
        title: 'Preview Unavailable',
        siteName: 'Unknown Site',
        sourceUrl: request.url,
        description: 'Unable to generate preview for this URL',
      };
    }
  }
}
