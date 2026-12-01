import React from 'react';
import {
  Calendar,
  CheckSquare,
  FileText,
  Flame,
  GraduationCap,
  LayoutDashboard,
  Moon,
  Network,
  Sparkles,
  Timer,
  X,
} from 'lucide-react';
import { useScholar } from '../../context/ScholarContext';
import type { ViewRoute } from '../../types/scholar';
import { format12Hour, getInitials } from '../../utils/format';

export const Sidebar: React.FC = () => {
  const {
    activeView,
    navigate,
    mobileSidebarOpen,
    setMobileSidebarOpen,
    profile,
    assignments,
    flashcardSets,
    openSettingsModal,
    setBedtimeModalOpen,
  } = useScholar();

  const activeAsgCount = assignments.filter((a) => a.status !== 'completed').length;
  const xpPct = Math.min(100, Math.round((profile.currentXP / Math.max(1, profile.targetXP)) * 100));

  const navItems: Array<{
    view: ViewRoute;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    matches?: ViewRoute[];
  }> = [
    { view: 'dashboard', label: 'Home', icon: <LayoutDashboard className="w-4 h-4 mr-2.5" /> },
    {
      view: 'flashcards',
      label: 'Flashcards',
      icon: <Sparkles className="w-4 h-4 mr-2.5 text-indigo-400" />,
      badge: flashcardSets.length,
      matches: ['flashcards', 'unstuck'],
    },
    {
      view: 'assignments',
      label: 'Assignments',
      icon: <FileText className="w-4 h-4 mr-2.5" />,
      badge: activeAsgCount,
    },
    { view: 'planner', label: 'Study Planner', icon: <Calendar className="w-4 h-4 mr-2.5" /> },
    { view: 'quizzes', label: 'Quizzes', icon: <CheckSquare className="w-4 h-4 mr-2.5" /> },
    { view: 'progress', label: 'My Progress', icon: <Timer className="w-4 h-4 mr-2.5" /> },
  ];

  const isNavActive = (view: ViewRoute, matches?: ViewRoute[]) =>
    matches ? matches.includes(activeView) : activeView === view;

  return (
    <aside
      className={`${
        mobileSidebarOpen ? 'fixed inset-0 z-50 flex' : 'hidden md:flex'
      } flex-col w-64 shrink-0 bg-[#172033] text-slate-300 border-r border-slate-800 h-screen sticky top-0 z-30 select-none`}
    >
      {/* Brand Header */}
      <div className="h-16 px-5 border-b border-slate-800 flex items-center justify-between">
        <button
          onClick={() => navigate('dashboard')}
          className="flex items-center space-x-2.5 text-left cursor-pointer"
        >
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white shadow-sm">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold text-sm tracking-tight text-white">ScholarFlow AI</div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-indigo-400">
              4-Agent Swarm
            </div>
          </div>
        </button>
        {mobileSidebarOpen && (
          <button
            onClick={() => setMobileSidebarOpen(false)}
            className="md:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Configurable Student Profile Badge */}
      <div className="px-5 py-3.5 border-b border-slate-800 bg-[#1E293B]/60 flex items-center justify-between">
        <button
          onClick={() => openSettingsModal(true)}
          className="flex items-center space-x-2.5 min-w-0 text-left group rounded-lg -ml-1.5 pl-1.5 pr-2 py-1 hover:bg-slate-800/80 transition cursor-pointer"
          title="Edit Profile & Settings"
        >
          <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
            {getInitials(profile.name)}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-white truncate group-hover:text-indigo-300 transition">
              {profile.name}
            </div>
            <div className="text-[10px] text-slate-400 truncate">{profile.grade}</div>
          </div>
        </button>

        <button
          onClick={() => openSettingsModal(false)}
          className="p-1.5 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-slate-800 transition cursor-pointer"
          title="Profile & Engine Settings"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
        </button>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 p-3.5 space-y-1 overflow-y-auto">
        {navItems.map((item) => (
          <button
            key={item.view}
            onClick={() => navigate(item.view)}
            className={`sidebar-nav-btn ${isNavActive(item.view, item.matches) ? 'active' : ''}`}
          >
            {item.icon}
            <span>{item.label}</span>
            {typeof item.badge === 'number' && (
              <span className="ml-auto text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#1E293B] text-slate-300 border border-slate-700">
                {item.badge}
              </span>
            )}
          </button>
        ))}

        <div className="pt-3 pb-1">
          <div className="h-[1px] bg-slate-800 my-1" />
        </div>

        <button
          onClick={() => navigate('swarm')}
          className={`sidebar-nav-btn ${activeView === 'swarm' ? 'active' : ''}`}
        >
          <Network className="w-4 h-4 mr-2.5 text-indigo-400" />
          <span>Swarm Monitor</span>
          <span
            className="ml-auto w-2 h-2 rounded-full bg-emerald-400 animate-pulse"
            title="4 Specialized Agents Active"
          />
        </button>
      </nav>

      {/* Bottom Progress & Bedtime Defense Card */}
      <div className="p-4 m-3 rounded-xl bg-[#1E293B] border border-slate-800 space-y-3 shadow-inner">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-white">Level {profile.level} Scholar</span>
          <span className="text-[10px] font-mono text-slate-400">
            {profile.currentXP}/{profile.targetXP} XP
          </span>
        </div>

        <div className="w-full bg-[#0F172A] rounded-full h-1.5 overflow-hidden">
          <div
            className="bg-indigo-500 h-1.5 rounded-full transition-all duration-300"
            style={{ width: `${xpPct}%` }}
          />
        </div>

        <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
          <div className="flex items-center space-x-1.5">
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            <span className="font-semibold text-slate-200">{profile.streakDays}-Day Streak</span>
          </div>
          <button
            onClick={() => setBedtimeModalOpen(true)}
            className="text-indigo-400 hover:text-indigo-300 font-medium flex items-center space-x-1 cursor-pointer"
            title="Bedtime Defense"
          >
            <Moon className="w-3 h-3 text-amber-400" />
            <span>{format12Hour(profile.targetBedtime)}</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
