import * as cheerio from 'cheerio';
import { MetadataExtractionResult } from '../types';

export class MetadataExtractorService {
  static extractMetadata(html: string, url: string): MetadataExtractionResult {
    // For very large HTML, limit the search scope to improve performance
    const maxHtmlSize = 1024 * 1024; // 1MB
    const searchHtml = html.length > maxHtmlSize ? html.substring(0, maxHtmlSize) : html;
    
    const $ = cheerio.load(searchHtml);
    
    // Debug: Log the first part of HTML to see structure
    console.log('HTML Preview:', searchHtml.substring(0, 1000));
    
    // Extract title
    const title = this.extractTitle($);
    console.log('Extracted title:', title);
    
    // Extract image
    const image = this.extractImage($, url);
    console.log('Extracted image:', image);
    
    // Extract price and currency
    const { price, currency } = this.extractPrice($);
    console.log('Extracted price:', price, 'currency:', currency);
    
    // Extract site name
    const siteName = this.extractSiteName($, url);
    console.log('Extracted site name:', siteName);
    
    // Extract description
    const description = this.extractDescription($);
    console.log('Extracted description:', description);
    
    return {
      title,
      image,
      price,
      currency,
      siteName,
      description,
    };
  }

  private static extractTitle($: cheerio.CheerioAPI): string {
    // Try Open Graph title first
    let title = $('meta[property="og:title"]').attr('content');
    
    if (!title) {
      // Try Twitter Card title
      title = $('meta[name="twitter:title"]').attr('content');
    }
    
    if (!title) {
      // Try oEmbed title
      title = $('meta[name="oembed:title"]').attr('content');
    }
    
    if (!title) {
      // Try Amazon India specific selectors
      title = $('h1#title, h1.a-size-large, .product-title, .item-title').first().text().trim();
    }
    
    if (!title) {
      // Try more specific Amazon India selectors
      const titleSelectors = [
        'h1[data-automation-id="product-title"]',
        'h1[data-testid="product-title"]',
        'h1.a-size-large.product-title-word-break',
        'h1.a-size-large.a-spacing-none.a-color-base',
        'h1.a-size-large.a-spacing-none',
        'h1.a-size-large',
        '.a-size-large.product-title-word-break',
        '.product-title',
        '.item-title',
        '[data-automation-id="product-title"]',
        '[data-testid="product-title"]',
      ];
      
      for (const selector of titleSelectors) {
        const titleElement = $(selector).first();
        if (titleElement.length) {
          title = titleElement.text().trim();
          console.log('Found title with selector:', selector, 'Title:', title);
          break;
        }
      }
    }
    
    if (!title) {
      // Try structured data title
      $('script[type="application/ld+json"]').each((_, element) => {
        try {
          const data = JSON.parse($(element).html() || '{}');
          if (data.name && !title) {
            title = data.name;
          }
        } catch {
          // Ignore JSON parsing errors
        }
      });
    }
    
    if (!title) {
      // Fallback to page title
      title = $('title').text().trim();
    }
    
    if (!title) {
      // Last resort - use h1
      title = $('h1').first().text().trim();
    }
    
    // If still no good title, try to find it in the page content
    if (!title || title === 'Amazon.in' || title === 'Untitled') {
      // Look for product-like text patterns in the page
      const pageText = $.text();
      const productPatterns = [
        /([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\s+(?:SSD|HDD|USB|External|Portable|Wireless|Bluetooth|Smartphone|Laptop|Tablet|Headphones|Speaker|Camera|Gaming|Console))/i,
        /([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\s+\d+\s*(?:TB|GB|MB|KB|TB|GB|MB|KB))/i,
        /([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\s+(?:Series|Pro|Max|Ultra|Premium|Elite|Standard))/i,
      ];
      
      for (const pattern of productPatterns) {
        const match = pageText.match(pattern);
        if (match && match[1]) {
          title = match[1].trim();
          console.log('Found title using pattern:', pattern, 'Title:', title);
          break;
        }
      }
    }
    
    // Clean up the title (remove extra whitespace, newlines, etc.)
    title = title.replace(/\s+/g, ' ').trim();
    
    return title || 'Untitled';
  }

  private static extractImage($: cheerio.CheerioAPI, baseUrl: string): string | undefined {
    // Try Open Graph image first
    let image = $('meta[property="og:image"]').attr('content');
    
    if (!image) {
      // Try Twitter Card image
      image = $('meta[name="twitter:image"]').attr('content');
    }
    
    if (!image) {
      // Try oEmbed image
      image = $('meta[name="oembed:image"]').attr('content');
    }
    
    if (!image) {
      // Try Amazon India specific selectors
      image = $('.imgTagWrapper img, .a-dynamic-image, .product-image img, .item-image img').first().attr('src');
    }
    
    if (!image) {
      // Try structured data image
      $('script[type="application/ld+json"]').each((_, element) => {
        try {
          const data = JSON.parse($(element).html() || '{}');
          if (data.image && !image) {
            image = Array.isArray(data.image) ? data.image[0] : data.image;
          }
        } catch {
          // Ignore JSON parsing errors
        }
      });
    }
    
    if (!image) {
      // Fallback to first significant image
      image = $('img[src*="product"], img[src*="item"], img[src*="main"]').first().attr('src');
    }
    
    // Make image URL absolute if it's relative
    if (image && !image.startsWith('http')) {
      try {
        const base = new global.URL(baseUrl);
        image = new global.URL(image, base).toString();
      } catch {
        // If URL construction fails, return undefined
        image = undefined;
      }
    }
    
    return image;
  }

  private static extractPrice($: cheerio.CheerioAPI): { price?: number; currency?: string } {
    // Try structured data first
    let price: number | undefined;
    let currency: string | undefined;
    
    // Look for JSON-LD structured data
    $('script[type="application/ld+json"]').each((_, element) => {
      try {
        const data = JSON.parse($(element).html() || '{}');
        if (data.offers?.price) {
          price = parseFloat(data.offers.price);
          currency = data.offers.priceCurrency;
        }
      } catch {
        // Ignore JSON parsing errors
      }
    });
    
    if (!price) {
      // Try microdata
      const priceElement = $('[itemprop="price"]');
      if (priceElement.length) {
        const priceText = priceElement.attr('content') || priceElement.text();
        price = this.parsePrice(priceText);
        currency = priceElement.attr('contentCurrency');
      }
    }
    
    if (!price) {
      // Try common price selectors
      const priceSelectors = [
        '.price',
        '.product-price',
        '.item-price',
        '[class*="price"]',
        '[id*="price"]',
        // Amazon India specific selectors
        '.a-price-whole',
        '.a-price .a-offscreen',
        '.a-price-range .a-price-range-min .a-offscreen',
        '[data-a-color="price"] .a-offscreen',
        '.a-price .a-price-symbol + .a-price-whole',
      ];
      
      for (const selector of priceSelectors) {
        const priceElement = $(selector).first();
        if (priceElement.length) {
          const priceText = priceElement.text();
          price = this.parsePrice(priceText);
          if (price) break;
        }
      }
    }
    
    // Try to extract currency from the page if not found
    if (!currency) {
      // Look for currency symbols or text
      const currencySelectors = [
        '.a-price-symbol',
        '[class*="currency"]',
        '[id*="currency"]',
        '.price-currency',
      ];
      
      for (const selector of currencySelectors) {
        const currencyElement = $(selector).first();
        if (currencyElement.length) {
          const currencyText = currencyElement.text().trim();
          if (currencyText) {
            currency = this.normalizeCurrency(currencyText);
            break;
          }
        }
      }
      
      // If still no currency, try to infer from the URL or page content
      if (!currency) {
        currency = this.inferCurrencyFromContext($);
      }
    }
    
    return { price, currency };
  }

  private static parsePrice(priceText: string): number | undefined {
    // Remove common price text and extract numeric value
    const cleanText = priceText.replace(/[^\d.,]/g, '');
    const price = parseFloat(cleanText.replace(',', '.'));
    return isNaN(price) ? undefined : price;
  }

  private static normalizeCurrency(currencyText: string): string {
    // Normalize common currency symbols and text
    const currencyMap: { [key: string]: string } = {
      '₹': 'INR',
      'Rs.': 'INR',
      'Rs': 'INR',
      '$': 'USD',
      '€': 'EUR',
      '£': 'GBP',
      '¥': 'JPY',
      'INR': 'INR',
      'USD': 'USD',
      'EUR': 'EUR',
      'GBP': 'GBP',
      'JPY': 'JPY',
    };
    
    const normalized = currencyText.trim();
    return currencyMap[normalized] || currencyMap[normalized.toUpperCase()] || normalized;
  }

  private static inferCurrencyFromContext($: cheerio.CheerioAPI): string {
    // Try to infer currency from page content or URL patterns
    const pageText = $.text().toLowerCase();
    
    if (pageText.includes('₹') || pageText.includes('rs.') || pageText.includes('rs ')) {
      return 'INR';
    }
    if (pageText.includes('$') || pageText.includes('usd')) {
      return 'USD';
    }
    if (pageText.includes('€') || pageText.includes('eur')) {
      return 'EUR';
    }
    if (pageText.includes('£') || pageText.includes('gbp')) {
      return 'GBP';
    }
    
    // Default to INR for Amazon India
    return 'INR';
  }

  private static extractSiteName($: cheerio.CheerioAPI, url: string): string {
    // Try Open Graph site name first
    let siteName = $('meta[property="og:site_name"]').attr('content');
    
    if (!siteName) {
      // Try Twitter Card site
      siteName = $('meta[name="twitter:site"]').attr('content');
    }
    
    if (!siteName) {
      // Try application name
      siteName = $('meta[name="application-name"]').attr('content');
    }
    
    if (!siteName) {
      // Fallback to domain name
      try {
        const domain = new global.URL(url).hostname;
        siteName = domain.replace(/^www\./, '').split('.')[0];
        // Capitalize first letter
        siteName = siteName.charAt(0).toUpperCase() + siteName.slice(1);
      } catch {
        siteName = 'Unknown Site';
      }
    }
    
    return siteName || 'Unknown Site';
  }

  private static extractDescription($: cheerio.CheerioAPI): string | undefined {
    // Try Open Graph description first
    let description = $('meta[property="og:description"]').attr('content');
    
    if (!description) {
      // Try Twitter Card description
      description = $('meta[name="twitter:description"]').attr('content');
    }
    
    if (!description) {
      // Try meta description
      description = $('meta[name="description"]').attr('content');
    }
    
    if (!description) {
      // Try oEmbed description
      description = $('meta[name="oembed:description"]').attr('content');
    }
    
    if (!description) {
      // Try Amazon India specific selectors
      description = $('.feature-bullets .a-list-item, .product-description, .item-description').first().text().trim();
    }
    
    if (!description) {
      // Try more specific Amazon India selectors
      const descSelectors = [
        '.feature-bullets .a-list-item',
        '.product-description',
        '.item-description',
        '.a-expander-content .a-list-item',
        '.a-unordered-list .a-list-item',
        '.a-section .a-list-item',
        '[data-automation-id="feature-bullets"] .a-list-item',
        '[data-testid="feature-bullets"] .a-list-item',
        '.a-expander-content p',
        '.product-description p',
        '.a-section p',
      ];
      
      for (const selector of descSelectors) {
        const descElement = $(selector).first();
        if (descElement.length) {
          description = descElement.text().trim();
          console.log('Found description with selector:', selector, 'Description:', description?.substring(0, 100));
          break;
        }
      }
    }
    
    if (!description) {
      // Fallback to first paragraph
      description = $('p').first().text().trim();
    }
    
    // Clean up the description
    if (description) {
      description = description.replace(/\s+/g, ' ').trim();
      // Limit description length
      if (description.length > 200) {
        description = description.substring(0, 200) + '...';
      }
    }
    
    // If still no good description, try to find it in the page content
    if (!description || description === 'Amazon.in') {
      // Look for product features and specifications
      const pageText = $.text();
      const featurePatterns = [
        /(Hard drive form factor:.*?)(?=\n|$)/i,
        /(Digital storage capacity:.*?)(?=\n|$)/i,
        /(Connectivity technology:.*?)(?=\n|$)/i,
        /(Special Feature:.*?)(?=\n|$)/i,
        /(Brand:.*?)(?=\n|$)/i,
        /(Compatible Devices:.*?)(?=\n|$)/i,
      ];
      
      for (const pattern of featurePatterns) {
        const match = pageText.match(pattern);
        if (match && match[1]) {
          description = match[1].trim();
          console.log('Found description using pattern:', pattern, 'Description:', description?.substring(0, 100));
          break;
        }
      }
      
      // If still no description, try to find any meaningful text
      if (!description) {
        const paragraphs = $('p, .a-list-item, .a-section').map((_, el) => $(el).text().trim()).get();
        for (const p of paragraphs) {
          if (p.length > 20 && p.length < 200 && !p.includes('Amazon') && !p.includes('Cookie')) {
            description = p;
            console.log('Found description from paragraph:', description?.substring(0, 100));
            break;
          }
        }
      }
    }
    
    return description;
  }
}
