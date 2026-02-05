import * as dotenv from 'dotenv';
dotenv.config({
  path: process.env.NODE_ENV === 'production'
    ? '.env.production'
    : '.env',
});

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger, ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import compression from 'compression';
import { v4 as uuidv4 } from 'uuid';
const cookieParser = require('cookie-parser');

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  logger.log(`LabFlow backend starting. CWD: ${process.cwd()}`);

  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // ✅ Trust Render's proxy
  app.set('trust proxy', 1);

  // ✅ Security middleware
  app.use(helmet({
    contentSecurityPolicy: false, // Disable for API, handle in frontend
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }));

  // ✅ Compression
  app.use(compression());

  // ✅ Rate limiting for auth
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 50,
    message: 'Too many requests',
    standardHeaders: true,
  });
  app.use('/auth/login', authLimiter);
  app.use('/auth/refresh-token', authLimiter);

  // ✅ CORS
  const allowedOrigins = [
    'http://localhost:8080',
    'http://192.168.1.10:8080',
    'https://labflow.onrender.com',
    'https://www.labflow.onrender.com',
    'https://labflow.nurrix.com',
  ];

  app.enableCors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        logger.warn(`CORS blocked: ${origin}`);
        callback(new Error('Not allowed'));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'Origin', 'X-Device-Id',],
    exposedHeaders: ['X-Total-Count', 'X-Request-ID'],
  });

  // ✅ Cookie parser
  app.use(cookieParser());

  // ✅ Request ID & logging
  const httpLogger = new Logger('HTTP');
  app.use((req, res, next) => {
    const requestId = req.headers['x-request-id'] || uuidv4();
    req['id'] = requestId;
    res.setHeader('X-Request-ID', requestId);

    const start = Date.now();
    res.on('finish', () => {
      const duration = Date.now() - start;
      const status = res.statusCode;
      httpLogger.log(`[${requestId}] ${req.method} ${req.url} - ${status} (${duration}ms)`);
    });
    next();
  });

  // ✅ Validation
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }));

  // ✅ Static files
  app.useStaticAssets(join(__dirname, '..', 'uploads'), {
    prefix: '/uploads/',
    maxAge: '1d',
  });

  // ✅ Health checks
  // app.get('/health', (req, res) => {
  //   res.json({ status: 'OK', timestamp: new Date().toISOString() });
  // });

  // ✅ Start server
  const server = await app.listen(3000);

  // ✅ Graceful shutdown
  process.on('SIGTERM', () => {
    logger.warn('SIGTERM received, shutting down...');
    server.close(() => {
      logger.log('Server closed');
      process.exit(0);
    });
  });
}

bootstrap();