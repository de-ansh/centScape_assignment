import axios, { AxiosError } from 'axios';
import { HTMLFetchResult } from '../types';

export class HTMLFetcherService {
  private static readonly TIMEOUT_MS = 5000;
  private static readonly MAX_REDIRECTS = 3;
  private static readonly MAX_HTML_SIZE_KB = 2048;
  private static readonly USER_AGENT = 'Mozilla/5.0 (compatible; CentscapeBot/1.0)';

  static async fetchHTML(url: string): Promise<HTMLFetchResult> {
    try {
      const response = await axios.get(url, {
        timeout: this.TIMEOUT_MS,
        maxRedirects: this.MAX_REDIRECTS,
        headers: {
          'User-Agent': this.USER_AGENT,
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
          'Accept-Encoding': 'gzip, deflate',
          'Connection': 'keep-alive',
          'Upgrade-Insecure-Requests': '1',
        },
        validateStatus: (status) => status < 400,
        responseType: 'text',
      });

      // Validate content type
      const contentType = response.headers['content-type'] || '';
      if (!contentType.includes('text/html')) {
        throw new Error('Content-Type is not text/html');
      }

      // Validate HTML size
      const htmlSizeKB = Buffer.byteLength(response.data, 'utf8') / 1024;
      if (htmlSizeKB > this.MAX_HTML_SIZE_KB) {
        // For very large HTML, try to extract just the essential parts
        if (htmlSizeKB > this.MAX_HTML_SIZE_KB * 2) {
          // If HTML is extremely large (>4MB), truncate it to just the head and first part of body
          const truncatedHtml = this.truncateHTML(response.data);
          const truncatedSizeKB = Buffer.byteLength(truncatedHtml, 'utf8') / 1024;
          console.warn(`HTML size (${htmlSizeKB.toFixed(2)}KB) was extremely large, truncated to ${truncatedSizeKB.toFixed(2)}KB`);
          
          return {
            html: truncatedHtml,
            finalUrl: response.request.res.responseUrl || url,
            contentType: contentType,
            size: truncatedSizeKB,
          };
        } else {
          throw new Error(`HTML size (${htmlSizeKB.toFixed(2)}KB) exceeds maximum allowed size (${this.MAX_HTML_SIZE_KB}KB)`);
        }
      }

      return {
        html: response.data,
        finalUrl: response.request.res.responseUrl || url,
        contentType: contentType,
        size: htmlSizeKB,
      };
    } catch (error) {
      if (error instanceof AxiosError) {
        if (error.code === 'ECONNABORTED') {
          throw new Error('Request timeout');
        }
        if (error.response) {
          throw new Error(`HTTP ${error.response.status}: ${error.response.statusText}`);
        }
        if (error.request) {
          throw new Error('Network error - no response received');
        }
      }
      throw error;
    }
  }

  static async fetchHTMLWithRetry(url: string, maxRetries: number = 2): Promise<HTMLFetchResult> {
    let lastError: Error;
    
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await this.fetchHTML(url);
      } catch (error) {
        lastError = error as Error;
        
        if (attempt < maxRetries) {
          // Wait before retry (exponential backoff)
          const delay = Math.pow(2, attempt) * 1000;
          await new Promise(resolve => global.setTimeout(resolve, delay));
        }
      }
    }
    
    throw lastError!;
  }

  private static truncateHTML(html: string): string {
    try {
      // Try to extract just the head and first part of body
      const headMatch = html.match(/<head[^>]*>[\s\S]*?<\/head>/i);
      const bodyStartMatch = html.match(/<body[^>]*>/i);
      const bodyEndMatch = html.match(/<\/body>/i);
      
      if (headMatch && bodyStartMatch && bodyEndMatch) {
        const head = headMatch[0];
        const bodyStart = bodyStartMatch[0];
        const bodyEnd = '</body>';
        
        // Get first 100KB of body content (usually contains the main content)
        const bodyStartIndex = html.indexOf(bodyStartMatch[0]) + bodyStartMatch[0].length;
        const bodyContent = html.substring(bodyStartIndex, bodyStartIndex + 100 * 1024);
        
        return `<!DOCTYPE html><html><head>${head}</head><body>${bodyStart}${bodyContent}${bodyEnd}</html>`;
      }
      
      // Fallback: just take first 500KB
      return html.substring(0, 500 * 1024);
    } catch {
      // If parsing fails, just truncate to first 500KB
      return html.substring(0, 500 * 1024);
    }
  }
}
