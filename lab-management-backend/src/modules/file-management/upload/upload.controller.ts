import {
  Controller,
  Post,
  UploadedFile,
  UploadedFiles,
  UseInterceptors,
  BadRequestException,
  UseGuards,
  Body,
  Req,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { JwtAuthGuard } from '@modules/authentication/auth/jwt-auth.guard';
import { renameSync, existsSync, mkdirSync } from 'fs';
import { Request } from 'express';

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
export class UploadController
{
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

   // ✅ Radiology imagery upload
    @UseGuards(JwtAuthGuard)
    @Post('radiology-imagery')
    @UseInterceptors(
      FilesInterceptor('attachments', 10, {
        storage: diskStorage({
          destination: (req, file, cb) => {
            // Save to temp folder first
            const dir = join(__dirname, '..', '..', 'uploads', 'radiology', 'tmp');
            if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
            cb(null, dir);
          },
          filename: (req, file, cb) => {
            const ext = extname(file.originalname).toLowerCase();
            const base = file.originalname.split(".")[0].replace(/[^\w\d\- ]/g, "_");
            cb(null, `${base}-${Date.now()}${ext}`);
          }
        }),
        limits: { fileSize: 15 * 1024 * 1024 },
        fileFilter: (req, file, cb) => {
          const allowedTypes = ['image/png', 'image/jpg', 'image/jpeg', 'application/pdf'];
          if (!allowedTypes.includes(file.mimetype)) {
            cb(new BadRequestException('Only image or pdf files allowed'), false);
          } else {
            cb(null, true);
          }
        }
      })
    )
    async uploadRadiologyImagery(
      @UploadedFiles() files: Express.Multer.File[],
      @Req() req: RequestWithUser,
    ) {
      if (!files?.length) throw new BadRequestException('No attachments uploaded');
      const { patientId, testName } = req.body;
      const labId = req.user.labId;

      if (!patientId || !testName || !labId) {
        throw new BadRequestException('Missing labId, patientId, or testName');
      }

      // Build final path
      const safeTest = String(testName).replace(/[^\w\d\- ]/g, "_");
      const destDir = join(__dirname, '..', '..', 'uploads', 'radiology', labId, patientId, safeTest);
      if (!existsSync(destDir)) mkdirSync(destDir, { recursive: true });

      // Move each file from tmp to final dir
      const baseUrl = ('http://localhost:3000').replace(/\/$/, '');

      const attachments = files.map(file => {
        const destPath = join(destDir, file.filename);
        renameSync(file.path, destPath); // Move file
        const ext = extname(file.originalname).toLowerCase();
        const isImage = ['.png', '.jpg', '.jpeg'].includes(ext);
        const relPath = `uploads/radiology/${labId}/${patientId}/${safeTest}/${file.filename}`;
        return {
          url: `${baseUrl}/${relPath}`,
          type: isImage ? "image" : "pdf",
          name: file.originalname
        };
      });

      return { attachments };
    }
}