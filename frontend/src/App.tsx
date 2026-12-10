import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/AppLayout'
import EmployeesPage from './pages/EmployeesPage'
import TimeEntriesPage from './pages/TimeEntriesPage'
export default function App() {
  return <BrowserRouter><Routes><Route element={<AppLayout />}>
    <Route index element={<Navigate to="/personal" replace />} /><Route path="personal" element={<EmployeesPage />} /><Route path="tidrapporter" element={<TimeEntriesPage />} />
    <Route path="*" element={<div><h1>Sidan finns inte</h1><a href="/personal">Till personal</a></div>} />
  </Route></Routes></BrowserRouter>
}
