export interface EmployeeInput { firstName: string; lastName: string; email: string; phone: string; active: boolean }
export interface Employee extends EmployeeInput { id: string }
