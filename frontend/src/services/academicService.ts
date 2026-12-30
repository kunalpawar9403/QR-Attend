import { apiClient } from './apiClient';
import type { ApiSuccessResponse, PaginatedResponse } from '@/types/api';
import type {
  BatchItem,
  ClassItem,
  Department,
  EmployeeItem,
  StudentItem,
} from '@/types/domain';

export const academicService = {
  // Departments
  listDepartments(params?: Record<string, string | number | boolean | undefined>) {
    return apiClient.get<PaginatedResponse<Department>>('/departments', { params });
  },
  createDepartment(body: { name: string; code: string; description?: string }) {
    return apiClient.post<ApiSuccessResponse<Department>>('/departments', body);
  },
  updateDepartment(id: string, body: { name?: string; code?: string; description?: string; isActive?: boolean }) {
    return apiClient.patch<ApiSuccessResponse<Department>>(`/departments/${id}`, body);
  },
  deleteDepartment(id: string) {
    return apiClient.delete<void>(`/departments/${id}`);
  },

  // Classes
  listClasses(params?: Record<string, string | number | boolean | undefined>) {
    return apiClient.get<PaginatedResponse<ClassItem>>('/classes', { params });
  },
  createClass(body: { departmentId?: string; name: string; code: string; academicYear?: string }) {
    return apiClient.post<ApiSuccessResponse<ClassItem>>('/classes', body);
  },
  updateClass(id: string, body: { departmentId?: string; name?: string; code?: string; academicYear?: string; isActive?: boolean }) {
    return apiClient.patch<ApiSuccessResponse<ClassItem>>(`/classes/${id}`, body);
  },
  deleteClass(id: string) {
    return apiClient.delete<void>(`/classes/${id}`);
  },

  // Batches
  listBatches(params?: Record<string, string | number | boolean | undefined>) {
    return apiClient.get<PaginatedResponse<BatchItem>>('/batches', { params });
  },
  createBatch(body: { classId: string; name: string; code: string; startDate?: string; endDate?: string }) {
    return apiClient.post<ApiSuccessResponse<BatchItem>>('/batches', body);
  },
  updateBatch(id: string, body: { classId?: string; name?: string; code?: string; isActive?: boolean }) {
    return apiClient.patch<ApiSuccessResponse<BatchItem>>(`/batches/${id}`, body);
  },
  deleteBatch(id: string) {
    return apiClient.delete<void>(`/batches/${id}`);
  },

  // Employees
  listEmployees(params?: Record<string, string | number | boolean | undefined>) {
    return apiClient.get<PaginatedResponse<EmployeeItem>>('/employees', { params });
  },
  createEmployee(body: { userId: string; departmentId?: string; shiftId?: string; employeeCode: string; designation?: string; hireDate?: string }) {
    return apiClient.post<ApiSuccessResponse<EmployeeItem>>('/employees', body);
  },
  updateEmployee(id: string, body: { departmentId?: string; shiftId?: string; employeeCode?: string; designation?: string; isActive?: boolean }) {
    return apiClient.patch<ApiSuccessResponse<EmployeeItem>>(`/employees/${id}`, body);
  },
  deleteEmployee(id: string) {
    return apiClient.delete<void>(`/employees/${id}`);
  },

  // Students
  listStudents(params?: Record<string, string | number | boolean | undefined>) {
    return apiClient.get<PaginatedResponse<StudentItem>>('/students', { params });
  },
  createStudent(body: { userId: string; classId?: string; batchId?: string; studentCode: string; rollNumber?: string; enrollmentDate?: string }) {
    return apiClient.post<ApiSuccessResponse<StudentItem>>('/students', body);
  },
  updateStudent(id: string, body: { classId?: string; batchId?: string; studentCode?: string; rollNumber?: string; isActive?: boolean }) {
    return apiClient.patch<ApiSuccessResponse<StudentItem>>(`/students/${id}`, body);
  },
  deleteStudent(id: string) {
    return apiClient.delete<void>(`/students/${id}`);
  },
};
