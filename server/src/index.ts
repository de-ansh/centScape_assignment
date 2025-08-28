import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { rateLimit } from 'express-rate-limit';
import { URLPreviewService } from './services/urlPreviewService';
import { URLPreviewRequest } from './types';
import { requestLogger, errorLogger } from './middleware/logging';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet());

// CORS configuration
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'],
  credentials: true,
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000'),
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '10'),
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

// Body parsing middleware
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Logging middleware
app.use(requestLogger);

// Basic health check endpoint
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// URL Preview endpoint
app.post('/preview', async (req, res) => {
  try {
    const { url }: URLPreviewRequest = req.body;
    
    // Validate request body
    if (!url || typeof url !== 'string') {
      return res.status(400).json({ 
        error: 'URL is required and must be a string',
        code: 'MISSING_URL'
      });
    }

    // Generate preview
    const preview = await URLPreviewService.generatePreview({ url });
    
    if ('error' in preview) {
      // Handle different error types
      switch (preview.code) {
        case 'INVALID_URL':
          return res.status(400).json(preview);
        case 'TIMEOUT':
        case 'CONTENT_TOO_LARGE':
        case 'INVALID_CONTENT_TYPE':
          return res.status(422).json(preview);
        case 'HTTP_ERROR':
        case 'NETWORK_ERROR':
          return res.status(503).json(preview);
        default:
          return res.status(500).json(preview);
      }
    }
    
    // Return successful preview
    return res.json(preview);
  } catch (error) {
    console.error('Preview endpoint error:', error);
    return res.status(500).json({ 
      error: 'Internal server error',
      code: 'INTERNAL_ERROR'
    });
  }
});

// Error handling middleware
app.use(errorLogger);
app.use((_err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  res.status(500).json({ error: 'Internal server error' });
});

// 404 handler
app.use('/*', (_req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});
