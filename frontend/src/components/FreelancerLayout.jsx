import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Sparkles,
  LogOut,
  FolderKanban,
  CheckSquare,
  MonitorPlay,
  FileText,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function FreelancerLayout({ children, projectId }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    {
      label: 'All Projects',
      to: '/freelancer/dashboard',
      icon: LayoutDashboard,
      active: location.pathname === '/freelancer/dashboard',
    },
  ];

  const projectItems = projectId
    ? [
        {
          label: 'Project Overview',
          to: `/freelancer/projects/${projectId}`,
          icon: FileText,
          active: location.pathname === `/freelancer/projects/${projectId}`,
        },
        {
          label: 'Requirement Checklist',
          to: `/freelancer/projects/${projectId}/checklist`,
          icon: CheckSquare,
          active: location.pathname === `/freelancer/projects/${projectId}/checklist`,
        },
        {
          label: 'UI Generation',
          to: `/freelancer/projects/${projectId}/generate`,
          icon: Sparkles,
          active: location.pathname === `/freelancer/projects/${projectId}/generate`,
        },
        {
          label: 'Generated Preview',
          to: `/freelancer/projects/${projectId}/preview`,
          icon: MonitorPlay,
          active: location.pathname === `/freelancer/projects/${projectId}/preview`,
        },
      ]
    : [];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      <aside className="w-full md:w-64 md:sticky md:top-0 md:h-screen bg-white border-b md:border-b-0 md:border-r border-slate-200 flex flex-col justify-between shrink-0 z-20">
        <div>
          <div className="h-16 px-5 flex items-center justify-between border-b border-slate-100">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold text-sm">
                BR
              </div>
              <div>
                <span className="font-semibold text-slate-900 tracking-tight block leading-none">
                  BriefReady
                </span>
                <span className="text-[11px] text-slate-500 font-medium">
                  Freelancer Studio
                </span>
              </div>
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Toggle navigation"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

          <nav className={`${mobileMenuOpen ? 'block' : 'hidden'} md:block p-3 space-y-1`}>
            <p className="px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Workspace
            </p>
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    item.active
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Link>
              );
            })}

            {projectItems.length > 0 && (
              <>
                <p className="px-3 pt-4 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <FolderKanban className="w-3.5 h-3.5" />
                  Active Project
                </p>
                {projectItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                        item.active
                          ? 'bg-indigo-50 text-indigo-700'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {item.label}
                    </Link>
                  );
                })}
              </>
            )}
          </nav>
        </div>

        <div
          className={`${
            mobileMenuOpen ? 'flex' : 'hidden'
          } md:flex p-3 border-t border-slate-100 items-center justify-between gap-2`}
        >
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-900 truncate">{user?.name}</p>
            <p className="text-xs text-slate-500 truncate">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
            title="Log out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 p-6 lg:p-8">{children}</main>
    </div>
  );
}
