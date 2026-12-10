import type { Employee, EmployeeInput } from '../types/employee'
import { apiRequest } from './apiClient'
export const personnelApiUrl = (import.meta.env.VITE_PERSONNEL_API_URL ?? '').trim()
export const employeeService = {
  list: () => apiRequest<Employee[]>(personnelApiUrl, '/employees'),
  create: (input: EmployeeInput) => apiRequest<Employee>(personnelApiUrl, '/employees', 'POST', input),
  update: (id: string, input: EmployeeInput) => apiRequest<Employee>(personnelApiUrl, '/employees/' + encodeURIComponent(id), 'PUT', input),
  remove: (id: string) => apiRequest<void>(personnelApiUrl, '/employees/' + encodeURIComponent(id), 'DELETE'),
}
