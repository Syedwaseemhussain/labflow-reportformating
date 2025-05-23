import {
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
  UseGuards,
  Req,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';
import { Request } from 'express';
import { existsSync, mkdirSync } from 'fs';

// ✅ Custom request interface to access req.user.labId
interface RequestWithUser extends Request {
  user: {
    _id: string;
    labId: string;
    email: string;
    role: any;
  };
}

@Controller('upload')
export class UploadController {
  constructor() {
    const logoPath = join(__dirname, '..', '..', 'uploads', 'logos');
    if (!existsSync(logoPath)) {
      mkdirSync(logoPath, { recursive: true });
    }
  }

  @UseGuards(JwtAuthGuard)
  @Post('logo')
  @UseInterceptors(FileInterceptor('file', {
    storage: diskStorage({
      destination: './uploads/logos',
      filename: (req: RequestWithUser, file, cb) => {
        const labId = req.user.labId;
        const ext = extname(file.originalname).toLowerCase();
        cb(null, `${labId}${ext}`);
      },
    }),
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
    fileFilter: (req, file, cb) => {
      const allowedTypes = ['image/png', 'image/jpg', 'image/jpeg'];
      if (!allowedTypes.includes(file.mimetype)) {
        cb(new BadRequestException('Only .png, .jpg and .jpeg files are allowed'), false);
      } else {
        cb(null, true);
      }
    },
  }))
  async uploadLogo(@UploadedFile() file: Express.Multer.File, @Req() req: RequestWithUser) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    const labId = req.user.labId;
    const ext = extname(file.originalname).toLowerCase();
    const baseUrl = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
    const url = `${baseUrl}/uploads/logos/${labId}${ext}`;

    return { url };
  }
}
