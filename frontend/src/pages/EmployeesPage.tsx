import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import type { Employee, EmployeeInput } from '../types/employee'
import { employeeService, personnelApiUrl } from '../services/employeeService'
import { errorMessage } from '../services/apiClient'

const blank: EmployeeInput = { firstName: '', lastName: '', email: '', phone: '', active: true }
export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[] | null>(null)
  const [form, setForm] = useState<EmployeeInput>(blank)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(!!personnelApiUrl)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  async function load() {
    setLoading(true); setError(''); setEmployees(null)
    try { setEmployees(await employeeService.list()) } catch (err) { setError(errorMessage(err)) }
    finally { setLoading(false) }
  }
  useEffect(() => {
    if (!personnelApiUrl) return
    // Ignore stale responses after React cleans up this effect.
    let cancelled = false
    employeeService.list().then(data => { if (!cancelled) setEmployees(data) })
      .catch(err => { if (!cancelled) setError(errorMessage(err)) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])
  function reset() { setForm(blank); setEditingId(null) }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const input = { ...form, firstName: form.firstName.trim(), lastName: form.lastName.trim(), email: form.email.trim(), phone: form.phone.trim() }
    if (!input.firstName || !input.lastName || !input.email) { setError('Ange förnamn, efternamn och e-post.'); return }
    setBusy(true); setError(''); setMessage('')
    try {
      if (editingId) await employeeService.update(editingId, input)
      else await employeeService.create(input)
      reset(); setMessage('Medarbetaren har sparats.'); await load()
    } catch (err) { setError(errorMessage(err)) } finally { setBusy(false) }
  }
  async function change(employee: Employee, remove: boolean) {
    if (remove && !window.confirm('Vill du ta bort ' + employee.firstName + ' ' + employee.lastName + '?')) return
    setBusy(true); setError(''); setMessage('')
    try {
      if (remove) await employeeService.remove(employee.id)
      else {
        // PUT replaces the full record, so keep the existing contact details.
        const { firstName, lastName, email, phone } = employee
        await employeeService.update(employee.id, { firstName, lastName, email, phone, active: false })
      }
      if (editingId === employee.id) reset()
      setMessage(remove ? 'Medarbetaren har tagits bort.' : 'Medarbetaren har inaktiverats.'); await load()
    } catch (err) { setError(errorMessage(err)) } finally { setBusy(false) }
  }
  const filtered = employees?.filter(e => (e.firstName + ' ' + e.lastName).toLocaleLowerCase('sv').includes(search.trim().toLocaleLowerCase('sv')))
  return <>
    <div className="page-heading"><div><div className="eyebrow">PERSONALADMINISTRATION</div><h1>Personal</h1><p>Hantera medarbetare och håll kontaktuppgifterna uppdaterade.</p></div><span className="page-number">01 / PERSONAL</span></div>
    {!personnelApiUrl && <div className="notice" role="status"><strong>Personal-API är inte konfigurerat.</strong> Anslut API för att hämta och hantera personal.</div>}
    {error && <div className="alert alert-danger" role="alert">{error}</div>}
    {message && <div className="alert alert-success" role="status">{message}</div>}
    <div className="content-grid"><section className="panel"><div className="panel-heading"><h2>Medarbetare</h2><button className="btn btn-sm btn-outline-secondary" disabled={!personnelApiUrl || loading || busy} onClick={() => void load()}>Uppdatera</button></div>
      <div className="filter-bar"><label className="w-100">Sök på namn<input className="form-control mt-2" type="search" placeholder="Sök medarbetare…" value={search} onChange={e => setSearch(e.target.value)} disabled={!employees || busy} /></label></div>
      <div className="table-responsive"><table className="table align-middle"><thead><tr><th>Namn</th><th>Kontakt</th><th>Status</th><th>Åtgärder</th></tr></thead><tbody>
        {filtered?.map(employee => <tr key={employee.id}><td className="fw-semibold">{employee.firstName} {employee.lastName}</td><td>{employee.email}<br /><span className="text-secondary">{employee.phone || '—'}</span></td><td><span className={'status-pill ' + (employee.active ? 'is-active' : '')}>{employee.active ? 'Aktiv' : 'Inaktiv'}</span></td><td><div className="row-actions"><button className="btn btn-sm btn-outline-secondary" disabled={busy || loading} onClick={() => { setEditingId(employee.id); setForm({ firstName: employee.firstName, lastName: employee.lastName, email: employee.email, phone: employee.phone, active: employee.active }); setMessage('') }}>Redigera</button>{employee.active && <button className="btn btn-sm btn-outline-secondary" disabled={busy || loading} onClick={() => void change(employee, false)}>Inaktivera</button>}<button className="btn btn-sm btn-outline-danger" disabled={busy || loading} onClick={() => void change(employee, true)}>Ta bort</button></div></td></tr>)}
      </tbody></table></div>
      {loading ? <div className="empty-state" role="status">Hämtar personal…</div> : employees === null ? <div className="empty-state">{personnelApiUrl ? 'Personallistan är inte tillgänglig.' : 'Anslut personal-API för att visa medarbetare.'}</div> : !filtered?.length && <div className="empty-state"><h3>{employees.length ? 'Ingen matchning' : 'Inga medarbetare ännu'}</h3><p>{employees.length ? 'Prova ett annat namn.' : 'Lägg till den första medarbetaren i formuläret.'}</p></div>}
      <p className="panel-note">
        Personal-API:t kan ännu inte kontrollera historiska tidrapporter vid radering.
        Inaktivera medarbetaren om tidrapporter finns eller om du är osäker.
      </p>
    </section><section className="panel form-panel"><div className="panel-heading"><h2>{editingId ? 'Redigera medarbetare' : 'Ny medarbetare'}</h2></div><form onSubmit={save}>
      <p className="text-secondary small">Fält med * är obligatoriska.</p><fieldset disabled={!personnelApiUrl || busy || loading}>
        {(['firstName', 'lastName', 'email', 'phone'] as const).map(key => <label className="form-label d-block" key={key}>{({firstName:'Förnamn *',lastName:'Efternamn *',email:'E-post *',phone:'Telefon'})[key]}<input className="form-control mt-2" type={key === 'email' ? 'email' : key === 'phone' ? 'tel' : 'text'} required={key !== 'phone'} value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} /></label>)}
        <label className="form-check my-4"><input className="form-check-input" type="checkbox" checked={form.active} onChange={e => setForm({...form, active: e.target.checked})} /><span className="form-check-label">Aktiv medarbetare</span></label>
        <button className="btn btn-primary w-100" type="submit">{busy ? 'Sparar…' : editingId ? 'Spara ändringar' : 'Lägg till medarbetare'}</button>
      </fieldset>{editingId && <button type="button" className="btn btn-link w-100 mt-2" disabled={busy} onClick={reset}>Avbryt redigering</button>}
      <p className="small text-secondary mt-3 mb-0">Uppgifterna sparas först när API har godkänt dem.</p>
    </form></section></div>
  </>
}
