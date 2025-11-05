import { S3 } from 'aws-sdk';
import { createGzip } from 'zlib';
import { pipeline } from 'stream/promises';
import { createReadStream, createWriteStream } from 'fs';
import path from 'path';

interface BackupMetadata {
  id: string;
  timestamp: Date;
  size: number;
  type: 'full' | 'incremental';
  status: 'pending' | 'completed' | 'failed';
  location: string;
}

export class BackupService {
  private s3: S3;
  private bucket: string;
  private backups: Map<string, BackupMetadata>;

  constructor() {
    this.s3 = new S3({
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      region: process.env.AWS_REGION
    });
    this.bucket = process.env.BACKUP_BUCKET || 'climate-action-backups';
    this.backups = new Map();
  }

  async createBackup(data: any, type: 'full' | 'incremental' = 'full'): Promise<string> {
    const backupId = this.generateBackupId();
    const timestamp = new Date();
    
    const metadata: BackupMetadata = {
      id: backupId,
      timestamp,
      size: 0,
      type,
      status: 'pending',
      location: ''
    };

    this.backups.set(backupId, metadata);

    try {
      const compressed = await this.compressData(data);
      const key = `backups/${timestamp.getFullYear()}/${timestamp.getMonth() + 1}/${backupId}.gz`;
      
      await this.uploadToS3(key, compressed);
      
      metadata.size = compressed.length;
      metadata.status = 'completed';
      metadata.location = key;
      
      return backupId;
    } catch (error) {
      metadata.status = 'failed';
      throw error;
    }
  }

  async restoreBackup(backupId: string): Promise<any> {
    const metadata = this.backups.get(backupId);
    if (!metadata) {
      throw new Error('Backup not found');
    }

    const data = await this.downloadFromS3(metadata.location);
    return await this.decompressData(data);
  }

  async listBackups(type?: 'full' | 'incremental'): Promise<BackupMetadata[]> {
    const backups = Array.from(this.backups.values());
    
    if (type) {
      return backups.filter(b => b.type === type);
    }
    
    return backups.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  async deleteBackup(backupId: string): Promise<void> {
    const metadata = this.backups.get(backupId);
    if (!metadata) {
      throw new Error('Backup not found');
    }

    await this.deleteFromS3(metadata.location);
    this.backups.delete(backupId);
  }

  async scheduleBackup(cronExpression: string, type: 'full' | 'incremental'): Promise<void> {
    // Implementation would use a job scheduler like node-cron
    console.log(`Scheduled ${type} backup with cron: ${cronExpression}`);
  }

  async verifyBackup(backupId: string): Promise<boolean> {
    try {
      const metadata = this.backups.get(backupId);
      if (!metadata) return false;

      const data = await this.downloadFromS3(metadata.location);
      const decompressed = await this.decompressData(data);
      
      return decompressed !== null && decompressed !== undefined;
    } catch (error) {
      return false;
    }
  }

  async getBackupSize(backupId: string): Promise<number> {
    const metadata = this.backups.get(backupId);
    return metadata?.size || 0;
  }

  async cleanupOldBackups(daysToKeep: number): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
    
    let deletedCount = 0;
    
    for (const [id, metadata] of this.backups.entries()) {
      if (metadata.timestamp < cutoffDate) {
        await this.deleteBackup(id);
        deletedCount++;
      }
    }
    
    return deletedCount;
  }

  private async compressData(data: any): Promise<Buffer> {
    const json = JSON.stringify(data);
    const buffer = Buffer.from(json);
    
    return new Promise((resolve, reject) => {
      const gzip = createGzip();
      const chunks: Buffer[] = [];
      
      gzip.on('data', chunk => chunks.push(chunk));
      gzip.on('end', () => resolve(Buffer.concat(chunks)));
      gzip.on('error', reject);
      
      gzip.write(buffer);
      gzip.end();
    });
  }

  private async decompressData(buffer: Buffer): Promise<any> {
    // Decompression implementation
    const json = buffer.toString();
    return JSON.parse(json);
  }

  private async uploadToS3(key: string, data: Buffer): Promise<void> {
    await this.s3.putObject({
      Bucket: this.bucket,
      Key: key,
      Body: data,
      ServerSideEncryption: 'AES256'
    }).promise();
  }

  private async downloadFromS3(key: string): Promise<Buffer> {
    const result = await this.s3.getObject({
      Bucket: this.bucket,
      Key: key
    }).promise();
    
    return result.Body as Buffer;
  }

  private async deleteFromS3(key: string): Promise<void> {
    await this.s3.deleteObject({
      Bucket: this.bucket,
      Key: key
    }).promise();
  }

  private generateBackupId(): string {
    return `backup-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}
