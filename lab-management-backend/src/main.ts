
import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.production' });

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // ✅ Enhanced ValidationPipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,               // Strips properties that are not in the DTO
      forbidNonWhitelisted: true,   // Throws an error if unknown props are sent
      transform: true,              // Automatically transforms payloads to DTO types
    }),
  );

  app.enableCors({
    origin: [
        'http://localhost:8080',
        'http://192.168.1.12:8080',
        'https://labflow.onrender.com',       // ✅ your frontend domain
        'https://www.labflow.onrender.com',
      ],
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  app.use((req, res, next) => {
    console.log(`➡️ ${req.method} ${req.url}`);
    next();
  });

  // ✅ Serve static uploaded files
  app.useStaticAssets(join(__dirname, '..', 'uploads'), {
    prefix: '/uploads/',
  });

  await app.listen(3000);
}
bootstrap();
