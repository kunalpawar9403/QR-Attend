import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendPaginated, sendSuccess } from '../../utils/response';
import type {
  AttendanceSummaryQuery,
  DetailedReportQuery,
  ExportReportQuery,
} from './reports.schema';
import {
  exportReportBuffer,
  getAttendanceSummaryReport,
  getClassAndBatchReport,
  getDailyAttendanceReport,
  getDashboardAnalytics,
  getDetailedReport,
} from './reports.service';

export const summary = asyncHandler(async (req: Request, res: Response) => {
  const report = await getAttendanceSummaryReport(
    req.auth!.organizationId!,
    req.query as unknown as AttendanceSummaryQuery
  );
  sendSuccess(res, report);
});

export const daily = asyncHandler(async (req: Request, res: Response) => {
  const report = await getDailyAttendanceReport(
    req.auth!.organizationId!,
    req.query as unknown as AttendanceSummaryQuery
  );
  sendSuccess(res, report);
});

export const classAndBatch = asyncHandler(async (req: Request, res: Response) => {
  const report = await getClassAndBatchReport(
    req.auth!.organizationId!,
    req.query as unknown as AttendanceSummaryQuery
  );
  sendSuccess(res, report);
});

export const analytics = asyncHandler(async (req: Request, res: Response) => {
  const data = await getDashboardAnalytics(
    req.auth!.organizationId!,
    req.query as unknown as AttendanceSummaryQuery
  );
  sendSuccess(res, data);
});

export const detailed = asyncHandler(async (req: Request, res: Response) => {
  const result = await getDetailedReport(
    req.auth!.organizationId!,
    req.query as unknown as DetailedReportQuery
  );
  sendPaginated(res, result.items, result.pagination);
});

export const exportReport = asyncHandler(async (req: Request, res: Response) => {
  const { buffer, contentType, filename } = await exportReportBuffer(
    req.auth!.organizationId!,
    req.query as unknown as ExportReportQuery
  );
  res.setHeader('Content-Type', contentType);
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(buffer);
});
