import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import * as Handlebars from 'handlebars';
//import htmlToPdf from 'html-pdf-node';

@Injectable()
export class PDFService {
  private htmlTemplate: Handlebars.TemplateDelegate;
  private pdfTemplate: Handlebars.TemplateDelegate;

  constructor() {
    this.registerHelpers(); // ✅ Ab yeh method exist karti hai

    // Alag templates for HTML and PDF
    const htmlTemplatePath = path.join(__dirname, 'templates', 'daily-summary.hbs');
    const pdfTemplatePath = path.join(__dirname, 'templates', 'daily-summary.hbs');

    const htmlSrc = fs.readFileSync(htmlTemplatePath, 'utf8');
    const pdfSrc = fs.readFileSync(pdfTemplatePath, 'utf8');

    this.htmlTemplate = Handlebars.compile(htmlSrc);
    this.pdfTemplate = Handlebars.compile(pdfSrc);
  }

  // ✅ Yeh method add karein
  private registerHelpers() {
    Handlebars.registerHelper('currency', (n: any) =>
      `PKR ${Number(n || 0).toLocaleString('en-PK')}`
    );

    Handlebars.registerHelper('formatDate', (iso: any) => {
      try {
        const d = new Date(iso);
        return d.toLocaleDateString('en-GB');
      } catch {
        return iso;
      }
    });

    // Progress bar helper for HTML
    Handlebars.registerHelper('progressBar', (pct: number) => {
      const width = Math.min(100, Math.max(0, pct || 0));
      return `<div style="width: 100%; background: #f0f0f0; border-radius: 10px; overflow: hidden;">
                <div style="width: ${width}%; background: #4CAF50; height: 8px; border-radius: 10px;"></div>
              </div>`;
    });
  }

  generateDailySummaryHTML(summary: any, branding: any): string {
    const processedData = this.processSummaryData(summary);
    return this.htmlTemplate({ summary: processedData, branding });
  }

  // async generateDailySummaryPDF(summary: any, branding: any) {
  //   const processedData = this.processSummaryData(summary);
  //   const html = this.pdfTemplate({ summary: processedData, branding });

  //   const options: any = {
  //     format: 'A4',
  //     printBackground: true,
  //     args: ['--no-sandbox', '--disable-setuid-sandbox'],
  //   };

  //   return await htmlToPdf.generatePdf({ content: html }, options);
  // }

  private processSummaryData(summary: any) {
    // Common data processing for both HTML and PDF
    if (summary?.topTests?.length) {
      const max = Math.max(...summary.topTests.map((t: any) => t.count || 0)) || 1;
      summary.topTests = summary.topTests.map((t: any) => ({
        ...t,
        pctOfMax: Math.round(((t.count || 0) / max) * 100),
      }));
    }
    return summary;
  }
}