import { Response } from 'express';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export const sendSuccess = <T>(
  res: Response,
  data: T,
  statusCode = 200,
  meta?: Record<string, unknown>
): void => {
  res.status(statusCode).json({
    success: true,
    data,
    ...(meta ? { meta } : {}),
  });
};

export const sendCreated = <T>(res: Response, data: T): void => {
  sendSuccess(res, data, 201);
};

export const sendPaginated = <T>(
  res: Response,
  items: T[],
  pagination: PaginationMeta
): void => {
  res.status(200).json({
    success: true,
    data: items,
    meta: { pagination },
  });
};

export const sendNoContent = (res: Response): void => {
  res.status(204).send();
};
