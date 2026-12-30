import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendCreated, sendNoContent, sendPaginated, sendSuccess } from '../../utils/response';
import type {
  CreateStudentInput,
  ListStudentsQuery,
  UpdateStudentInput,
} from './students.schema';
import {
  createStudent,
  deleteStudent,
  getStudentById,
  listStudents,
  updateStudent,
} from './students.service';

export const list = asyncHandler(async (req: Request, res: Response) => {
  const result = await listStudents(
    req.auth!.organizationId!,
    req.query as unknown as ListStudentsQuery
  );
  sendPaginated(res, result.items, result.pagination);
});

export const getById = asyncHandler(async (req: Request, res: Response) => {
  const student = await getStudentById(req.auth!.organizationId!, req.params.id as string);
  sendSuccess(res, student);
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const student = await createStudent(
    req.auth!.organizationId!,
    req.body as CreateStudentInput
  );
  sendCreated(res, student);
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const student = await updateStudent(
    req.auth!.organizationId!,
    req.params.id as string,
    req.body as UpdateStudentInput
  );
  sendSuccess(res, student);
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  await deleteStudent(req.auth!.organizationId!, req.params.id as string);
  sendNoContent(res);
});
