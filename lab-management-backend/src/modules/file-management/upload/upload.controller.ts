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
import { Express } from 'express'; // Added import
import { Request } from 'express';
import * as admin from 'firebase-admin';
import { v4 as uuidv4 } from 'uuid';
import { extname } from 'path';
import { initializeFirebaseAdmin } from '@/shared/common/utils/firebaseAdmin';
import { JwtAuthGuard } from '@/shared/common/guards/jwt-auth.guard';

// Custom request interface
interface RequestWithUser extends Request {
  user: {
    _id: string;
    labId: string;
    email: string;
    role: any;
  };
}

@UseGuards(JwtAuthGuard)
@Controller('upload')
export class UploadController {
  private storage: admin.storage.Storage;

  constructor() {
    const admin = initializeFirebaseAdmin();
    this.storage = admin.storage();
  }

  private sanitizeFileName(name: string): string {
    return name.replace(/[^\w\d\-.]/g, '_').substring(0, 100);
  }

  private async uploadToFirebase(
    buffer: Buffer,
    destinationPath: string,
    metadata: {
      contentType?: string;
      metadata?: { [key: string]: string };
    } = {}
  ): Promise<string> {
    const bucket = this.storage.bucket();
    const file = bucket.file(destinationPath);

    await file.save(buffer, {
      metadata: {
        ...metadata,
        cacheControl: 'public, max-age=31536000',
      },
    });

    // Make the file publicly readable
    await file.makePublic();

    return `https://storage.googleapis.com/${bucket.name}/${destinationPath}`;
  }

  @UseGuards(JwtAuthGuard)
  @Post('logo')
  @UseInterceptors(FileInterceptor('file', {
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
    fileFilter: (req, file, cb) => {
      const allowedTypes = ['image/png', 'image/jpg', 'image/jpeg', 'image/webp',];
      if (!allowedTypes.includes(file.mimetype)) {
        cb(new BadRequestException('Only .png, .jpg and .jpeg files are allowed'), false);
      } else {
        cb(null, true);
      }
    },
  }))
  async uploadLogo(
    @UploadedFile() file: Express.Multer.File, // Fixed type
    @Body('type') type: 'lab' | 'affiliation',
    @Req() req: RequestWithUser
  ) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    const labId = req.user.labId;
    const ext = extname(file.originalname).toLowerCase();
    const sanitizedLabId = this.sanitizeFileName(labId);
    const timestamp = new Date().toISOString().split("T")[0];
    const sanitizedFileName = this.sanitizeFileName(file.originalname.split('.')[0]);
    const folder = type === 'affiliation' ? 'affiliations' : 'logos';
    const destinationPath = `${folder}/${sanitizedLabId}/${timestamp}_${sanitizedFileName}${ext}`;


    try {
      const url = await this.uploadToFirebase(
        file.buffer,
        destinationPath,
        { contentType: file.mimetype }
      );

      return { url };
    } catch (error) {
      console.error('Firebase upload error:', error);
      throw new BadRequestException('Failed to upload logo');
    }
  }

  @UseGuards(JwtAuthGuard)
  @Post('radiology-imagery')
  @UseInterceptors(FilesInterceptor('attachments', 10, {
    limits: { fileSize: 15 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
      const allowedTypes = [
        'image/png', 'image/jpg', 'image/jpeg',
        'application/pdf', 'image/webp', 'image/gif'
      ];
      if (!allowedTypes.includes(file.mimetype)) {
        cb(new BadRequestException('Only image or PDF files allowed'), false);
      } else {
        cb(null, true);
      }
    }
  }))
  async uploadRadiologyImagery(
    @UploadedFiles() files: Express.Multer.File[], // Fixed type
    @Req() req: RequestWithUser,
    @Body() body: { patientId: string; testName: string }
  ) {
    if (!files?.length) throw new BadRequestException('No attachments uploaded');

    const { patientId, testName } = body;
    const labId = req.user.labId;

    if (!patientId || !testName || !labId) {
      throw new BadRequestException('Missing labId, patientId, or testName');
    }

    const sanitizedLabId = this.sanitizeFileName(labId);
    const sanitizedPatientId = this.sanitizeFileName(patientId);
    const sanitizedTestName = this.sanitizeFileName(testName);

    try {
      const attachments = await Promise.all(
        files.map(async (file) => {
          const fileExtension = extname(file.originalname).toLowerCase();
          const uniqueFileName = `${uuidv4()}${fileExtension}`;
          const destinationPath = `radiology/${sanitizedLabId}/${sanitizedPatientId}/${sanitizedTestName}/${uniqueFileName}`;

          const url = await this.uploadToFirebase(
            file.buffer,
            destinationPath,
            {
              contentType: file.mimetype,
              metadata: {
                originalName: file.originalname,
                uploadedBy: req.user._id,
                labId: sanitizedLabId,
                patientId: sanitizedPatientId,
                testName: sanitizedTestName,
              }
            }
          );

          return {
            url,
            type: file.mimetype.startsWith('image/') ? 'image' : 'pdf',
            name: file.originalname
          };
        })
      );

      return { attachments };
    } catch (error) {
      console.error('Firebase upload error:', error);
      throw new BadRequestException('Failed to upload radiology files');
    }
  }
}