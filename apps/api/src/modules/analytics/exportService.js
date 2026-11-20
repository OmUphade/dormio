/**
 * @file exportService.js - Analytics & Operational Report Export Service (CSV & Printable PDF/HTML)
 */

import { ReportExportType, ExportFormat } from '@dormio/shared';

export class ExportService {
  /**
   * Escape and format CSV fields per RFC-4180
   * @param {any} val
   * @returns {string}
   */
  static formatCsvCell(val) {
    if (val === null || val === undefined) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  }

  /**
   * Build CSV String from headers and rows
   * @param {string[]} headers
   * @param {Array<Array<any>>} rows
   * @returns {string}
   */
  static buildCsv(headers, rows) {
    const headerLine = headers.map(ExportService.formatCsvCell).join(',');
    const dataLines = rows.map((row) => row.map(ExportService.formatCsvCell).join(','));
    return [headerLine, ...dataLines].join('\r\n');
  }

  /**
   * Generate Printable HTML document for PDF rendering / browser print
   * @param {string} title
   * @param {string} subtitle
   * @param {string[]} headers
   * @param {Array<Array<any>>} rows
   * @param {object} metadata
   * @returns {string}
   */
  static buildPrintableHtml(title, subtitle, headers, rows, metadata = {}) {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${title} - Dormio Official Report</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 40px; color: #0F172A; background: #FFFFFF; }
    .header { border-bottom: 2px solid #EA580C; padding-bottom: 16px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-end; }
    .title { font-size: 24px; font-weight: 700; color: #EA580C; margin: 0; }
    .subtitle { font-size: 14px; color: #64748B; margin-top: 4px; }
    .meta { font-size: 12px; color: #64748B; text-align: right; }
    table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 13px; }
    th { background: #FFF7ED; color: #9A3412; font-weight: 600; text-align: left; padding: 10px 12px; border: 1px solid #FED7AA; }
    td { padding: 8px 12px; border: 1px solid #E2E8F0; }
    tr:nth-child(even) { background: #F8FAFC; }
    .footer { margin-top: 32px; font-size: 11px; color: #94A3B8; text-align: center; border-top: 1px solid #E2E8F0; padding-top: 12px; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1 class="title">${title}</h1>
      <div class="subtitle">${subtitle}</div>
    </div>
    <div class="meta">
      <div>Generated: ${new Date().toISOString().replace('T', ' ').substring(0, 19)} IST</div>
      <div>Platform: Dormio Accommodation System</div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        ${headers.map((h) => `<th>${h}</th>`).join('')}
      </tr>
    </thead>
    <tbody>
      ${rows.map((r) => `<tr>${r.map((c) => `<td>${c !== null && c !== undefined ? c : '-'}</td>`).join('')}</tr>`).join('')}
    </tbody>
  </table>

  <div class="footer">
    This is an official computer-generated document from Dormio Operations Engine. Dormio &copy; ${new Date().getFullYear()}
  </div>
</body>
</html>`;
  }

  /**
   * Generate Report Payload
   * @param {string} type
   * @param {string} format
   * @param {object} data
   * @returns {{ contentType: string, filename: string, content: string }}
   */
  generateReport(type, format, data) {
    return ExportService.generateReport(type, format, data);
  }

  /**
   * Static implementation of Generate Report Payload
   */
  static generateReport(type, format, data) {
    const isCsv = format === ExportFormat.CSV;
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);

    switch (type) {
      case ReportExportType.RENT_ROLL_DUES: {
        const headers = [
          'Resident Name',
          'Room No',
          'Bed',
          'Monthly Rent (INR)',
          'Invoice Status',
          'Overdue Days',
          'Last UTR',
          'Due Date',
        ];
        const rows = (data.records || []).map((r) => [
          r.residentName,
          r.roomNumber,
          r.bedLabel,
          (r.amountPaise / 100).toFixed(2),
          r.status,
          r.overdueDays || 0,
          r.lastUtr || 'N/A',
          r.dueDate ? new Date(r.dueDate).toISOString().slice(0, 10) : 'N/A',
        ]);

        if (isCsv) {
          return {
            contentType: 'text/csv; charset=utf-8',
            filename: `rent-roll-dues-${timestamp}.csv`,
            content: ExportService.buildCsv(headers, rows),
          };
        }
        return {
          contentType: 'text/html; charset=utf-8',
          filename: `rent-roll-dues-${timestamp}.html`,
          content: ExportService.buildPrintableHtml(
            'Rent Roll & Dues Ledger',
            `Property: ${data.propertyName || 'Property'}`,
            headers,
            rows
          ),
        };
      }

      case ReportExportType.OCCUPANCY_VACANCY: {
        const headers = [
          'Floor',
          'Room No',
          'Room Type',
          'Total Beds',
          'Occupied Beds',
          'Vacant Beds',
          'Occupancy Rate (%)',
        ];
        const rows = (data.records || []).map((r) => [
          r.floorNumber || 1,
          r.roomNumber,
          r.roomType,
          r.capacity,
          r.occupied,
          r.vacant,
          r.capacity > 0 ? `${Math.round((r.occupied / r.capacity) * 100)}%` : '0%',
        ]);

        if (isCsv) {
          return {
            contentType: 'text/csv; charset=utf-8',
            filename: `occupancy-vacancy-${timestamp}.csv`,
            content: ExportService.buildCsv(headers, rows),
          };
        }
        return {
          contentType: 'text/html; charset=utf-8',
          filename: `occupancy-vacancy-${timestamp}.html`,
          content: ExportService.buildPrintableHtml(
            'Bed Occupancy & Vacancy Report',
            `Property: ${data.propertyName || 'Property'}`,
            headers,
            rows
          ),
        };
      }

      case ReportExportType.GATE_ATTENDANCE: {
        const headers = [
          'Date & Time (IST)',
          'Resident Name',
          'Room No',
          'Direction',
          'Pass Type',
          'Verdict',
          'Minutes Late',
        ];
        const rows = (data.records || []).map((r) => [
          new Date(r.scannedAt).toISOString().replace('T', ' ').slice(0, 19),
          r.residentName,
          r.roomNumber,
          r.direction,
          r.passType,
          r.verdict,
          r.minutesLate || 0,
        ]);

        if (isCsv) {
          return {
            contentType: 'text/csv; charset=utf-8',
            filename: `gate-attendance-${timestamp}.csv`,
            content: ExportService.buildCsv(headers, rows),
          };
        }
        return {
          contentType: 'text/html; charset=utf-8',
          filename: `gate-attendance-${timestamp}.html`,
          content: ExportService.buildPrintableHtml(
            'Gate Attendance & Curfew Audit Log',
            `Property: ${data.propertyName || 'Property'}`,
            headers,
            rows
          ),
        };
      }

      case ReportExportType.COMPLAINTS_SLA: {
        const headers = [
          'Ticket ID',
          'Category',
          'Resident Name',
          'Room No',
          'Priority',
          'Status',
          'Logged At',
          'SLA Remaining (Hours)',
          'Resolved At',
        ];
        const rows = (data.records || []).map((r) => [
          r.id,
          r.category,
          r.residentName,
          r.roomNumber,
          r.priority,
          r.status,
          new Date(r.createdAt).toISOString().replace('T', ' ').slice(0, 16),
          r.slaRemainingHours !== undefined ? r.slaRemainingHours : 'N/A',
          r.resolvedAt
            ? new Date(r.resolvedAt).toISOString().replace('T', ' ').slice(0, 16)
            : 'Unresolved',
        ]);

        if (isCsv) {
          return {
            contentType: 'text/csv; charset=utf-8',
            filename: `complaints-sla-${timestamp}.csv`,
            content: ExportService.buildCsv(headers, rows),
          };
        }
        return {
          contentType: 'text/html; charset=utf-8',
          filename: `complaints-sla-${timestamp}.html`,
          content: ExportService.buildPrintableHtml(
            'Maintenance Complaints & SLA Report',
            `Property: ${data.propertyName || 'Property'}`,
            headers,
            rows
          ),
        };
      }

      default:
        throw new Error(`Unsupported report type: ${type}`);
    }
  }
}

export const exportService = new ExportService();
