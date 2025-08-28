export interface URLPreviewRequest {
  url: string;
}

export interface URLPreviewResponse {
  title: string;
  image?: string;
  price?: number;
  currency?: string;
  siteName: string;
  sourceUrl: string;
  description?: string;
}

export interface MetadataExtractionResult {
  title: string;
  image?: string;
  price?: number;
  currency?: string;
  siteName: string;
  description?: string;
}

export interface HTMLFetchResult {
  html: string;
  finalUrl: string;
  contentType: string;
  size: number;
}

export interface ErrorResponse {
  error: string;
  code?: string;
  details?: string;
}
