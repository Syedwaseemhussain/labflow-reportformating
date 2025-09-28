import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import * as Handlebars from 'handlebars';
import * as htmlToPdf from 'html-pdf-node';

@Injectable()
export class PDFService {
  private template: Handlebars.TemplateDelegate;

  constructor() {
    const templatePath = path.join(__dirname, 'templates', 'daily-summary.hbs');
    const src = fs.readFileSync(templatePath, 'utf8');

    // helpers
    Handlebars.registerHelper('currency', (n: any) =>
      `PKR ${Number(n || 0).toLocaleString('en-PK')}`
    );
    Handlebars.registerHelper('formatDate', (iso: any) => {
      try {
        const d = new Date(iso);
        return d.toLocaleDateString('en-GB'); // dd/mm/yyyy
      } catch {
        return iso;
      }
    });

    this.template = Handlebars.compile(src);
  }

  async generateDailySummaryPDF(summary: any, branding: any) {
    // topTests % for progress bars
    if (summary?.topTests?.length) {
      const max = Math.max(...summary.topTests.map((t: any) => t.count || 0)) || 1;
      summary.topTests = summary.topTests.map((t: any) => ({
        ...t,
        pctOfMax: Math.round(((t.count || 0) / max) * 100),
      }));
    }

    const html = this.template({ summary, branding });

    // chromium flags (for docker/linux)
    const options: any = {
      format: 'A4',
      printBackground: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    };

    return await htmlToPdf.generatePdf({ content: html }, options);
  }
}
