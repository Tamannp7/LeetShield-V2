import { DEMO } from '../services/demo';
import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  ShieldCheck,
  LayoutDashboard,
  CalendarDays,
  Code2,
  History,
  Sparkles,
  Settings,
  LogOut,
  CircleDot,
  Puzzle, FlaskConical,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const navItems = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/heatmap', label: 'Activity heatmap', icon: CalendarDays },
  { to: '/questions', label: 'Questions', icon: Code2 },
  { to: '/history', label: 'Submission history', icon: History },
  { to: '/insights', label: 'AI insights', icon: Sparkles },
  ...(DEMO?[{to:'/lab',label:'Similarity lab',icon:FlaskConical}]:[]),
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-[#090b14] text-slate-100 flex flex-col md:flex-row">
      <aside className="w-full md:w-60 md:shrink-0 md:sticky md:top-0 md:h-screen bg-[#0d101d] border-b md:border-b-0 md:border-r border-[#1f243d] flex flex-col justify-between p-4">
        <div>
          <div className="flex items-center gap-2.5 px-2 py-3 mb-6">
            <div className="h-9 w-9 rounded-lg bg-violet-600/20 border border-violet-500/30 flex items-center justify-center text-violet-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="font-semibold tracking-tight text-white">LeetShield</div>
              <div className="text-[11px] text-slate-400">Originality Analytics</div>
            </div>
          </div>

          <div className="px-3 mb-2 text-[10px] tracking-widest font-semibold text-slate-500 uppercase">Workspace</div>
          <nav className="flex gap-1 overflow-x-auto md:block md:space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm whitespace-nowrap shrink-0 transition-colors ${
                      isActive
                        ? 'bg-violet-600/20 text-violet-300 border border-violet-500/30 font-medium'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-[#15192b]'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="hidden md:block mt-auto pt-4"><div className="mb-5 rounded-lg border border-[#293149] bg-[#141a2b] p-3"><div className="flex items-center gap-2 text-xs font-medium"><Puzzle size={14} className="text-violet-300"/> Chrome extension</div><div className="mt-2 flex items-center gap-2 text-xs text-slate-400"><CircleDot size={12} className={user?.extensionConnected?'text-emerald-400':'text-slate-500'}/>{DEMO?'Sample connection':user?.extensionConnected?'Connected':'Not connected'}</div></div>
        <div className="pt-4 border-t border-[#1f243d] flex items-center justify-between px-2">
          <div className="min-w-0">
            <div className="text-sm font-medium text-slate-200 truncate">{user?.name}</div>
            <div className="text-xs text-slate-500 truncate">
              {user?.leetcodeUsername || user?.email}
            </div>
          </div>
          {!DEMO&&<button
            onClick={logout}
            title="Log out"
            className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-[#15192b] transition-colors"
          >
            <LogOut className="h-4 w-4" />
          </button>}
        </div></div>
      </aside>

      <main className="flex-1 min-w-0"><div className="border-b border-[#222b40] px-5 md:px-8 py-4 flex flex-wrap items-center justify-between gap-3"><div className="flex gap-3 items-center"><div className="text-sm text-slate-400">Personal practice analytics</div>{!DEMO&&<button className="md:hidden text-slate-400" onClick={logout} aria-label="Log out"><LogOut size={16}/></button>}</div>{DEMO?<div className="rounded-full bg-amber-400/10 border border-amber-400/25 px-3 py-1 text-xs text-amber-200">Preview · sample data · no live API <a href="/" className="ml-3 underline text-white">Exit demo</a></div>:<div className="text-xs text-slate-400">UTC activity timeline</div>}</div><div className="p-5 md:p-8">{children}</div></main>
    </div>
  );
}
