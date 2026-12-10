import { NavLink, Outlet } from 'react-router-dom'
export default function AppLayout() {
  return <div className="app-shell"><aside className="sidebar">
    <NavLink className="brand" to="/personal"><span className="brand-mark">P</span> Personal & tid</NavLink>
    <div className="nav-caption">ADMINISTRATION</div>
    <nav aria-label="Huvudnavigation"><NavLink to="/personal">Personal <span aria-hidden="true">↗</span></NavLink><NavLink to="/tidrapporter">Tidrapporter <span aria-hidden="true">↗</span></NavLink></nav>
    <div className="sidebar-note">En organisation.<br />Personal och arbetstid på ett ställe.</div>
    </aside><div className="workspace"><header className="topbar"><span>Verksamhetsöversikt</span><span className="workspace-badge">Administration</span></header>
    <main id="main-content"><Outlet /></main><footer>Personal & tid <span>Personaladministration och tidrapportering</span></footer></div></div>
}
