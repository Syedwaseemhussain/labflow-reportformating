import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.production' });

//console.log('JWT_SECRET:', process.env.JWT_SECRET);
//console.log('JWT_REFRESH_SECRET:', process.env.JWT_REFRESH_SECRET);

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { RolesService } from './modules/user-management/roles/roles.service';
import { getModelToken } from '@nestjs/mongoose';


async function bootstrap() {
    console.log("🔥 LabFlow backend starting. Current working dir:", process.cwd());

  const app = await NestFactory.create<NestExpressApplication>(AppModule);



  // ✅ Enhanced ValidationPipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.enableCors({
    origin: [
      'http://localhost:8080',
      'http://192.168.1.12:8080',
      'https://labflow.onrender.com',
      'https://www.labflow.onrender.com',
      'https://labflow.nurrix.com',
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  app.use((req, res, next) => {
    console.log(`➡️ ${req.method} ${req.url}`);
    next();
  });

  app.useStaticAssets(join(__dirname, '..', 'uploads'), {
    prefix: '/uploads/',
  });

  await app.listen(3000);
}

bootstrap();