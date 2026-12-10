import { Injectable, NotFoundException } from '@nestjs/common';
import {
  Document,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
} from 'docx';
import * as ExcelJS from 'exceljs';
import { FileStoragePort } from '../../infra/storage/file-storage.port';
import { ObjectPathBuilder } from '../../infra/storage/object-path.builder';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class ExportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: FileStoragePort,
    private readonly objectPaths: ObjectPathBuilder,
  ) {}

  async checklist(organizationId: string, rfpId: string) {
    const questions = await this.prisma.question.findMany({
      where: { organizationId, rfpId },
      include: { answers: { orderBy: { version: 'desc' }, take: 1 } },
    });
    return questions.map((q) => ({
      questionId: q.id,
      text: q.text,
      status: q.status,
      answered: q.answers.length > 0,
    }));
  }

  async exportRfp(
    organizationId: string,
    rfpId: string,
    format: 'xlsx' | 'docx' | 'original',
  ) {
    const rfp = await this.prisma.rfp.findFirst({
      where: { id: rfpId, organizationId },
    });
    if (!rfp) {
      throw new NotFoundException('RFP not found');
    }
    const questions = await this.prisma.question.findMany({
      where: { rfpId },
      include: { answers: { orderBy: { version: 'desc' }, take: 1 } },
    });

    if (format === 'xlsx' || format === 'original') {
      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet('Responses');
      sheet.addRow(['Question', 'Answer', 'Status']);
      for (const q of questions) {
        sheet.addRow([
          q.text,
          q.answers[0]?.body ?? '',
          q.status,
        ]);
      }
      const buffer = Buffer.from(await workbook.xlsx.writeBuffer());
      const key = this.objectPaths.build({
        organizationId,
        entity: 'exports',
        entityId: rfpId,
        fileName: `${Date.now()}.xlsx`,
      });
      await this.storage.put(
        key,
        buffer,
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      const url = await this.storage.signedUrl(key, 3600);
      return { format: 'xlsx', downloadUrl: url };
    }

    const doc = new Document({
      sections: [
        {
          children: [
            new Paragraph({
              children: [new TextRun({ text: rfp.title, bold: true, size: 28 })],
            }),
            new Table({
              rows: [
                new TableRow({
                  children: [
                    new TableCell({ children: [new Paragraph('Question')] }),
                    new TableCell({ children: [new Paragraph('Answer')] }),
                  ],
                }),
                ...questions.map(
                  (q) =>
                    new TableRow({
                      children: [
                        new TableCell({ children: [new Paragraph(q.text)] }),
                        new TableCell({
                          children: [
                            new Paragraph(q.answers[0]?.body ?? ''),
                          ],
                        }),
                      ],
                    }),
                ),
              ],
            }),
          ],
        },
      ],
    });
    const buffer = await Packer.toBuffer(doc);
    const key = this.objectPaths.build({
      organizationId,
      entity: 'exports',
      entityId: rfpId,
      fileName: `${Date.now()}.docx`,
    });
    await this.storage.put(
      key,
      buffer,
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    );
    const url = await this.storage.signedUrl(key, 3600);
    return { format: 'docx', downloadUrl: url };
  }
}