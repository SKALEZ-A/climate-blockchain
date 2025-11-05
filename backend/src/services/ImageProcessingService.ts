import sharp from 'sharp';
import { S3 } from 'aws-sdk';
import crypto from 'crypto';

interface ImageMetadata {
  width: number;
  height: number;
  format: string;
  size: number;
}

interface ProcessedImage {
  url: string;
  thumbnail: string;
  metadata: ImageMetadata;
}

export class ImageProcessingService {
  private s3: S3;
  private bucket: string;

  constructor() {
    this.s3 = new S3({
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      region: process.env.AWS_REGION
    });
    this.bucket = process.env.S3_BUCKET || 'climate-action-images';
  }

  async processAndUpload(buffer: Buffer, userId: string): Promise<ProcessedImage> {
    const imageId = crypto.randomBytes(16).toString('hex');
    
    // Process main image
    const processedImage = await sharp(buffer)
      .resize(1920, 1080, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 85, progressive: true })
      .toBuffer();

    // Create thumbnail
    const thumbnail = await sharp(buffer)
      .resize(300, 300, { fit: 'cover' })
      .jpeg({ quality: 80 })
      .toBuffer();

    // Get metadata
    const metadata = await sharp(processedImage).metadata();

    // Upload to S3
    const imageKey = `users/${userId}/images/${imageId}.jpg`;
    const thumbnailKey = `users/${userId}/thumbnails/${imageId}.jpg`;

    await Promise.all([
      this.uploadToS3(imageKey, processedImage, 'image/jpeg'),
      this.uploadToS3(thumbnailKey, thumbnail, 'image/jpeg')
    ]);

    return {
      url: this.getPublicUrl(imageKey),
      thumbnail: this.getPublicUrl(thumbnailKey),
      metadata: {
        width: metadata.width || 0,
        height: metadata.height || 0,
        format: metadata.format || 'jpeg',
        size: processedImage.length
      }
    };
  }

  async optimizeImage(buffer: Buffer, quality: number = 85): Promise<Buffer> {
    return await sharp(buffer)
      .jpeg({ quality, progressive: true })
      .toBuffer();
  }

  async createThumbnail(buffer: Buffer, width: number, height: number): Promise<Buffer> {
    return await sharp(buffer)
      .resize(width, height, { fit: 'cover' })
      .jpeg({ quality: 80 })
      .toBuffer();
  }

  async addWatermark(buffer: Buffer, watermarkText: string): Promise<Buffer> {
    const svg = `
      <svg width="200" height="50">
        <text x="10" y="30" font-family="Arial" font-size="20" fill="white" opacity="0.5">
          ${watermarkText}
        </text>
      </svg>
    `;

    return await sharp(buffer)
      .composite([{
        input: Buffer.from(svg),
        gravity: 'southeast'
      }])
      .toBuffer();
  }

  async convertFormat(buffer: Buffer, format: 'jpeg' | 'png' | 'webp'): Promise<Buffer> {
    const image = sharp(buffer);
    
    switch (format) {
      case 'jpeg':
        return await image.jpeg({ quality: 85 }).toBuffer();
      case 'png':
        return await image.png({ compressionLevel: 9 }).toBuffer();
      case 'webp':
        return await image.webp({ quality: 85 }).toBuffer();
      default:
        return buffer;
    }
  }

  async extractMetadata(buffer: Buffer): Promise<ImageMetadata> {
    const metadata = await sharp(buffer).metadata();
    return {
      width: metadata.width || 0,
      height: metadata.height || 0,
      format: metadata.format || 'unknown',
      size: buffer.length
    };
  }

  async cropImage(buffer: Buffer, x: number, y: number, width: number, height: number): Promise<Buffer> {
    return await sharp(buffer)
      .extract({ left: x, top: y, width, height })
      .toBuffer();
  }

  async rotateImage(buffer: Buffer, angle: number): Promise<Buffer> {
    return await sharp(buffer)
      .rotate(angle)
      .toBuffer();
  }

  async applyFilter(buffer: Buffer, filter: 'grayscale' | 'sepia' | 'blur'): Promise<Buffer> {
    const image = sharp(buffer);
    
    switch (filter) {
      case 'grayscale':
        return await image.grayscale().toBuffer();
      case 'sepia':
        return await image.tint({ r: 112, g: 66, b: 20 }).toBuffer();
      case 'blur':
        return await image.blur(5).toBuffer();
      default:
        return buffer;
    }
  }

  private async uploadToS3(key: string, buffer: Buffer, contentType: string): Promise<void> {
    await this.s3.putObject({
      Bucket: this.bucket,
      Key: key,
      Body: buffer,
      ContentType: contentType,
      ACL: 'public-read'
    }).promise();
  }

  private getPublicUrl(key: string): string {
    return `https://${this.bucket}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;
  }

  async deleteImage(url: string): Promise<void> {
    const key = url.split('.com/')[1];
    await this.s3.deleteObject({
      Bucket: this.bucket,
      Key: key
    }).promise();
  }
}
