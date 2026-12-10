import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import type { Employee } from '../types/employee'
import type { TimeEntry, TimeEntryInput } from '../types/timeEntry'
import { employeeService, personnelApiUrl } from '../services/employeeService'
import { timeEntryService, timeApiUrl } from '../services/timeEntryService'
import { errorMessage } from '../services/apiClient'
import { calculateWorkedMinutes, formatMinutes } from '../utils/timeCalculations'

const blank = { employeeId: '', workDate: '', startTime: '', endTime: '', breakMinutes: '60', description: '' }
export default function TimeEntriesPage() {
  // A null list is unavailable. An empty array means the request succeeded.
  const [employees, setEmployees] = useState<Employee[] | null>(null)
  const [entries, setEntries] = useState<TimeEntry[] | null>(null)
  const [form, setForm] = useState(blank)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [employeeFilter, setEmployeeFilter] = useState('')
  const [month, setMonth] = useState('')
  const [loading, setLoading] = useState(!!timeApiUrl)
  const [personnelLoading, setPersonnelLoading] = useState(!!personnelApiUrl)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [personnelError, setPersonnelError] = useState('')
  const [message, setMessage] = useState('')
  async function loadEntries() {
    setLoading(true); setEntries(null); setError('')
    try { setEntries(await timeEntryService.list()) } catch (err) { setError(errorMessage(err)) }
    finally { setLoading(false) }
  }
  async function loadEmployees() {
    setPersonnelLoading(true); setPersonnelError(''); setEmployees(null)
    try { setEmployees(await employeeService.list()) } catch (err) { setPersonnelError(errorMessage(err)) }
    finally { setPersonnelLoading(false) }
  }
  useEffect(() => {
    let cancelled = false
    // Load reports independently so they stay available if the personnel API fails.
    if (timeApiUrl) timeEntryService.list()
      .then(data => { if (!cancelled) setEntries(data) })
      .catch(err => { if (!cancelled) setError(errorMessage(err)) })
      .finally(() => { if (!cancelled) setLoading(false) })
    if (personnelApiUrl) employeeService.list()
      .then(data => { if (!cancelled) setEmployees(data) })
      .catch(err => { if (!cancelled) setPersonnelError(errorMessage(err)) })
      .finally(() => { if (!cancelled) setPersonnelLoading(false) })
    return () => { cancelled = true }
  }, [])
  let workedMinutes: number | null = null
  let calculationError = ''
  if (form.startTime && form.endTime) {
    try {
      // Number('') is zero, but an empty input must be treated as missing.
      if (form.breakMinutes === '') throw new Error('Ange rast i minuter.')
      workedMinutes = calculateWorkedMinutes(form.startTime, form.endTime, Number(form.breakMinutes))
    } catch (err) { calculationError = errorMessage(err) }
  }
  function reset() { setForm(blank); setEditingId(null) }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!form.employeeId || !form.workDate || !form.startTime || !form.endTime || !form.description.trim()) { setError('Fyll i alla obligatoriska fält.'); return }
    if (workedMinutes === null) { setError(calculationError || 'Kontrollera arbetstid och rast.'); return }
    const input: TimeEntryInput = { ...form, breakMinutes: Number(form.breakMinutes), description: form.description.trim() }
    setBusy(true); setError(''); setMessage('')
    try {
      if (editingId) await timeEntryService.update(editingId, input)
      else await timeEntryService.create(input)
      reset(); setMessage('Tidrapporten har sparats.'); await loadEntries()
    } catch (err) { setError(errorMessage(err)) } finally { setBusy(false) }
  }
  async function remove(entry: TimeEntry) {
    if (!window.confirm('Vill du ta bort tidrapporten för ' + entry.workDate + '?')) return
    setBusy(true); setError(''); setMessage('')
    try {
      await timeEntryService.remove(entry.id)
      if (editingId === entry.id) reset()
      setMessage('Tidrapporten har tagits bort.'); await loadEntries()
    } catch (err) { setError(errorMessage(err)) } finally { setBusy(false) }
  }
  // Match the local work date by prefix to avoid converting it to a time zone.
  const filtered = entries?.filter(e =>
    (!employeeFilter || e.employeeId === employeeFilter) &&
    (!month || e.workDate.startsWith(month + '-'))
  )
  let total: number | null = filtered ? 0 : null
  try {
    if (filtered) {
      total = filtered.reduce(
        (sum, e) => sum + calculateWorkedMinutes(e.startTime, e.endTime, e.breakMinutes),
        0,
      )
    }
  } catch {
    // Hide the total when an invalid report would make it incomplete.
    total = null
  }
  function employeeName(id: string) {
    const employee = employees?.find(e => e.id === id)
    return employee ? employee.firstName + ' ' + employee.lastName : 'Medarbetare (' + id + ')'
  }
  const canSave = !!timeApiUrl && employees !== null && !personnelLoading && !loading && !busy
  return <>
    <div className="page-heading"><div><div className="eyebrow">TIDRAPPORTERING</div><h1>Tidrapporter</h1><p>Registrera arbetsdagar och följ upp arbetad tid.</p></div><span className="page-number">02 / TIDRAPPORTER</span></div>
    {!timeApiUrl && <div className="notice" role="status"><strong>Tidrapporterings-API är inte konfigurerat.</strong> Anslut API för att hämta och hantera tidrapporter.</div>}
    {!personnelApiUrl && <div className="notice" role="status"><strong>Personal-API är inte konfigurerat.</strong> Medarbetare kan inte hämtas. Nya rapporter och redigering är avstängda.</div>}
    {personnelError && <div className="alert alert-warning" role="alert">Personal kunde inte hämtas: {personnelError}</div>}
    {error && <div className="alert alert-danger" role="alert">{error}</div>}
    {message && <div className="alert alert-success" role="status">{message}</div>}
    <div className="content-grid"><section className="panel"><div className="panel-heading"><h2>Rapporterad tid</h2><button className="btn btn-sm btn-outline-secondary" disabled={loading || personnelLoading || busy || (!timeApiUrl && !personnelApiUrl)} onClick={() => { if (timeApiUrl) void loadEntries(); if (personnelApiUrl) void loadEmployees() }}>Uppdatera</button></div>
      <div className="filter-bar row g-3 mx-0"><label className="col-sm-7">Medarbetare<select className="form-select mt-2" value={employeeFilter} disabled={!entries || busy} onChange={e => setEmployeeFilter(e.target.value)}><option value="">Alla medarbetare</option>{Array.from(new Set([...(employees?.map(e => e.id) ?? []), ...(entries?.map(e => e.employeeId) ?? [])])).map(id => <option key={id} value={id}>{employeeName(id)}</option>)}</select></label><label className="col-sm-5">Månad<input type="month" className="form-control mt-2" value={month} disabled={!entries || busy} onChange={e => setMonth(e.target.value)} /></label></div>
      <div className="total-bar"><span>Arbetad tid · aktuellt urval</span><strong>{total === null ? 'Ej tillgänglig' : formatMinutes(total)}</strong></div>
      <div className="table-responsive"><table className="table align-middle"><thead><tr><th>Medarbetare / datum</th><th>Arbetspass</th><th>Arbetad tid</th><th>Åtgärder</th></tr></thead><tbody>{filtered?.map(entry => {
        let duration = 'Ogiltig arbetstid'
        try {
          duration = formatMinutes(calculateWorkedMinutes(entry.startTime, entry.endTime, entry.breakMinutes))
        } catch {
          // Keep invalid reports visible so users can still act on them.
        }
        return <tr key={entry.id}><td><strong>{employeeName(entry.employeeId)}</strong><div>{entry.workDate}</div><div className="small text-secondary description">{entry.description}</div></td><td>{entry.startTime}–{entry.endTime}<div className="small text-secondary">Rast: {entry.breakMinutes} min</div></td><td>{duration}</td><td><div className="row-actions"><button className="btn btn-sm btn-outline-secondary" disabled={!canSave} onClick={() => { setEditingId(entry.id); setForm({employeeId:entry.employeeId,workDate:entry.workDate,startTime:entry.startTime,endTime:entry.endTime,breakMinutes:String(entry.breakMinutes),description:entry.description}); setMessage('') }}>Redigera</button><button className="btn btn-sm btn-outline-danger" disabled={busy || loading} onClick={() => void remove(entry)}>Ta bort</button></div></td></tr>
      })}</tbody></table></div>
      {loading ? <div className="empty-state" role="status">Hämtar tidrapporter…</div> : entries === null ? <div className="empty-state">{timeApiUrl ? 'Tidrapporter är inte tillgängliga.' : 'Anslut tidrapporterings-API för att visa rapporter.'}</div> : !filtered?.length && <div className="empty-state"><h3>Inga tidrapporter</h3><p>{entries.length ? 'Inga rapporter matchar ditt urval.' : 'Registrera den första arbetsdagen i formuläret.'}</p></div>}
      <p className="panel-note">Summan gäller alla rapporter i urvalet. Backend validerar uppgifterna vid varje sparning.</p>
    </section><section className="panel form-panel"><div className="panel-heading"><h2>{editingId ? 'Redigera tidrapport' : 'Ny tidrapport'}</h2></div><form onSubmit={save}><p className="small text-secondary">Fält med * är obligatoriska. Endast pass inom samma dag.</p>
      {personnelLoading && <p role="status">Hämtar medarbetare…</p>}{employees?.length === 0 && <p role="status">Lägg till personal innan du registrerar tid.</p>}
      <fieldset disabled={!canSave}>
        <label className="form-label d-block">Medarbetare *<select className="form-select mt-2" required value={form.employeeId} onChange={e => setForm({...form, employeeId:e.target.value})}><option value="">Välj medarbetare</option>{form.employeeId && !employees?.some(e => e.id === form.employeeId) && <option value={form.employeeId}>{employeeName(form.employeeId)}</option>}{employees?.map(e => <option key={e.id} value={e.id}>{e.firstName} {e.lastName}{!e.active ? ' (inaktiv)' : ''}</option>)}</select></label>
        <label className="form-label d-block">Arbetsdatum *<input className="form-control mt-2" required type="date" value={form.workDate} onChange={e => setForm({...form,workDate:e.target.value})} /></label>
        <div className="row g-3">{(['startTime','endTime'] as const).map(key => <label className="form-label col-6" key={key}>{key === 'startTime' ? 'Starttid *' : 'Sluttid *'}<input className="form-control mt-2" required type="time" value={form[key]} onChange={e => setForm({...form,[key]:e.target.value})} /></label>)}</div>
        <label className="form-label d-block">Rast i minuter *<input className="form-control mt-2" type="number" required min="0" step="1" value={form.breakMinutes} onChange={e => setForm({...form,breakMinutes:e.target.value})} /></label>
        <label className="form-label d-block">Arbetsbeskrivning *<textarea className="form-control mt-2" required rows={3} value={form.description} onChange={e => setForm({...form,description:e.target.value})} /></label>
        <div className="duration-preview" aria-live="polite"><span>Beräknad arbetstid</span><strong>{workedMinutes === null ? '—' : formatMinutes(workedMinutes)}</strong></div>
        {calculationError && <p className="text-danger small" role="alert">{calculationError}</p>}
        <button className="btn btn-primary w-100" type="submit">{busy ? 'Sparar…' : editingId ? 'Spara ändringar' : 'Spara tidrapport'}</button>
      </fieldset>{editingId && <button className="btn btn-link w-100 mt-2" type="button" disabled={busy} onClick={reset}>Avbryt redigering</button>}
    </form></section></div>
  </>
}
