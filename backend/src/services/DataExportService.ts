import { Parser } from 'json2csv';
import PDFDocument from 'pdfkit';
import ExcelJS from 'exceljs';
import { Readable } from 'stream';

interface ExportOptions {
  format: 'csv' | 'json' | 'pdf' | 'excel';
  fields?: string[];
  filename?: string;
}

export class DataExportService {
  async exportData(data: any[], options: ExportOptions): Promise<Buffer> {
    switch (options.format) {
      case 'csv':
        return this.exportToCSV(data, options.fields);
      case 'json':
        return this.exportToJSON(data);
      case 'pdf':
        return this.exportToPDF(data);
      case 'excel':
        return this.exportToExcel(data, options.fields);
      default:
        throw new Error('Unsupported export format');
    }
  }

  private async exportToCSV(data: any[], fields?: string[]): Promise<Buffer> {
    try {
      const parser = new Parser({ fields });
      const csv = parser.parse(data);
      return Buffer.from(csv, 'utf-8');
    } catch (error) {
      throw new Error('Failed to export to CSV');
    }
  }

  private async exportToJSON(data: any[]): Promise<Buffer> {
    try {
      const json = JSON.stringify(data, null, 2);
      return Buffer.from(json, 'utf-8');
    } catch (error) {
      throw new Error('Failed to export to JSON');
    }
  }

  private async exportToPDF(data: any[]): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument();
        const chunks: Buffer[] = [];

        doc.on('data', chunk => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', reject);

        doc.fontSize(20).text('Data Export Report', { align: 'center' });
        doc.moveDown();
        doc.fontSize(10).text(`Generated: ${new Date().toISOString()}`);
        doc.moveDown();

        data.forEach((item, index) => {
          doc.fontSize(12).text(`Record ${index + 1}`, { underline: true });
          Object.entries(item).forEach(([key, value]) => {
            doc.fontSize(10).text(`${key}: ${value}`);
          });
          doc.moveDown();
        });

        doc.end();
      } catch (error) {
        reject(new Error('Failed to export to PDF'));
      }
    });
  }

  private async exportToExcel(data: any[], fields?: string[]): Promise<Buffer> {
    try {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Data Export');

      if (data.length === 0) {
        return Buffer.from('');
      }

      const columns = fields || Object.keys(data[0]);
      worksheet.columns = columns.map(col => ({
        header: col,
        key: col,
        width: 15
      }));

      data.forEach(item => {
        worksheet.addRow(item);
      });

      worksheet.getRow(1).font = { bold: true };
      worksheet.getRow(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF4CAF50' }
      };

      const buffer = await workbook.xlsx.writeBuffer();
      return Buffer.from(buffer);
    } catch (error) {
      throw new Error('Failed to export to Excel');
    }
  }

  async exportUserData(userId: string, format: 'csv' | 'json' | 'pdf' | 'excel'): Promise<Buffer> {
    // Fetch user data from database
    const userData = await this.fetchUserData(userId);
    return this.exportData(userData, { format });
  }

  async exportAnalytics(startDate: Date, endDate: Date, format: 'csv' | 'json' | 'pdf' | 'excel'): Promise<Buffer> {
    const analyticsData = await this.fetchAnalyticsData(startDate, endDate);
    return this.exportData(analyticsData, { format });
  }

  private async fetchUserData(userId: string): Promise<any[]> {
    // Implementation would fetch from database
    return [];
  }

  private async fetchAnalyticsData(startDate: Date, endDate: Date): Promise<any[]> {
    // Implementation would fetch from database
    return [];
  }

  getContentType(format: string): string {
    const contentTypes: Record<string, string> = {
      csv: 'text/csv',
      json: 'application/json',
      pdf: 'application/pdf',
      excel: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    };
    return contentTypes[format] || 'application/octet-stream';
  }

  getFileExtension(format: string): string {
    const extensions: Record<string, string> = {
      csv: '.csv',
      json: '.json',
      pdf: '.pdf',
      excel: '.xlsx'
    };
    return extensions[format] || '';
  }
}
