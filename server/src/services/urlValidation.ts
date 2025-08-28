import { URL } from 'url';

export class URLValidationService {
  private static readonly MAX_URL_LENGTH = 2048;
  private static readonly ALLOWED_PROTOCOLS = ['http:', 'https:'];
  private static readonly BLOCKED_HOSTNAMES = [
    'localhost',
    '127.0.0.1',
    '0.0.0.0',
    '::1',
    '10.0.0.0',
    '172.16.0.0',
    '192.168.0.0',
  ];

  static validateURL(urlString: string): { isValid: boolean; error?: string; parsedUrl?: URL } {
    try {
      // Check URL length
      if (urlString.length > this.MAX_URL_LENGTH) {
        return { isValid: false, error: 'URL too long' };
      }

      // Parse URL
      const parsedUrl = new URL(urlString);

      // Check protocol
      if (!this.ALLOWED_PROTOCOLS.includes(parsedUrl.protocol)) {
        return { isValid: false, error: 'Invalid protocol. Only HTTP and HTTPS are allowed' };
      }

      // Check for blocked hostnames (SSRF protection)
      const hostname = parsedUrl.hostname.toLowerCase();
      if (this.isBlockedHostname(hostname)) {
        return { isValid: false, error: 'Access denied to this hostname' };
      }

      // Check for private IP addresses
      if (this.isPrivateIP(hostname)) {
        return { isValid: false, error: 'Access denied to private IP addresses' };
      }

      return { isValid: true, parsedUrl };
    } catch {
      return { isValid: false, error: 'Invalid URL format' };
    }
  }

  private static isBlockedHostname(hostname: string): boolean {
    return this.BLOCKED_HOSTNAMES.some(blocked => 
      hostname === blocked || hostname.endsWith(`.${blocked}`)
    );
  }

  private static isPrivateIP(hostname: string): boolean {
    // Simple regex for private IP ranges
    const privateIPRegex = /^(10\.|172\.(1[6-9]|2[0-9]|3[0-1])\.|192\.168\.)/;
    return privateIPRegex.test(hostname);
  }

  static normalizeURL(urlString: string): string {
    try {
      const url = new URL(urlString);
      
      // Remove UTM parameters
      const utmParams = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
      utmParams.forEach(param => url.searchParams.delete(param));
      
      // Remove fragments
      url.hash = '';
      
      // Normalize hostname (lowercase, remove www)
      url.hostname = url.hostname.toLowerCase().replace(/^www\./, '');
      
      return url.toString();
    } catch {
      return urlString;
    }
  }
}
