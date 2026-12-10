import { Injectable, NotFoundException } from '@nestjs/common';
import ExcelJS from 'exceljs';
import type { AuthUser } from '../../../common/types/auth-user';
import { WorkspaceCollections, requirementsCollectionPath } from '../core/workspace-collections';
import { DocumentStoreService } from '../document-store/document-store.service';

@Injectable()
export class ComplianceExportService {
  constructor(private readonly store: DocumentStoreService) {}

  async buildComplianceWorkbook(user: AuthUser, rfpId: string): Promise<Buffer> {
    const rfp = await this.store.readDocument(user, WorkspaceCollections.rfps, rfpId);
    if (!rfp.exists) throw new NotFoundException('RFP not found');
    const rows = await this.store.listCollection(user, requirementsCollectionPath(rfpId));
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Compliance');
    sheet.addRow([
      'S.No',
      'Reference',
      'Section',
      'Requirement',
      'Mandatory',
      'Compliance',
      'Response',
    ]);
    rows
      .sort((a, b) => Number(a.data.n ?? 0) - Number(b.data.n ?? 0))
      .forEach((row, index) => {
        sheet.addRow([
          index + 1,
          row.data.ref ?? '',
          row.data.section ?? '',
          row.data.text ?? '',
          row.data.mandatory ? 'Yes' : 'No',
          row.data.compliance ?? '',
          row.data.answer ?? '',
        ]);
      });
    sheet.getColumn(4).width = 60;
    sheet.getColumn(7).width = 50;
    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }
}