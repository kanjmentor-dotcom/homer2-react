import React from 'react';
import { Cpu, Flame, Menu, Moon } from 'lucide-react';
import { useScholar } from '../../context/ScholarContext';
import type { ViewRoute } from '../../types/scholar';
import { format12Hour } from '../../utils/format';

const VIEW_TITLES: Record<ViewRoute, string> = {
  dashboard: 'Dashboard',
  assignments: 'Assignments & Deconstruction',
  planner: 'Study Planner & Bedtime Defense',
  flashcards: 'Flashcards & Active Recall',
  quizzes: 'Practice Quizzes & Explanations',
  unstuck: 'Socratic Unstuck Assistant',
  progress: 'My Progress & Focus Studio',
  swarm: 'Swarm Monitor & Telemetry',
};

export const TopHeader: React.FC = () => {
  const { activeView, profile, setMobileSidebarOpen, setBedtimeModalOpen, openSettingsModal } =
    useScholar();

  const dateFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const isLiveGemini = Boolean(profile.geminiApiKey.trim());

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-20">
      <div className="flex items-center space-x-3">
        <button
          onClick={() => setMobileSidebarOpen(true)}
          className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-2">
          <h1 className="text-sm sm:text-base font-bold text-[#172033]">
            {VIEW_TITLES[activeView]}
          </h1>
          <span className="hidden sm:inline-block text-slate-300">•</span>
          <span className="hidden sm:inline-block text-xs text-slate-500 font-medium">
            {dateFormatted}
          </span>
        </div>
      </div>

      <div className="flex items-center space-x-2.5">
        <span className="md:hidden inline-flex items-center space-x-1 px-2 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold">
          <Flame className="w-3 h-3" />
          <span>{profile.streakDays}d</span>
        </span>

        <button
          onClick={() => setBedtimeModalOpen(true)}
          className="hidden sm:inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-amber-50 hover:bg-amber-100/70 border border-amber-200 text-amber-900 text-xs font-semibold transition cursor-pointer"
        >
          <Moon className="w-3.5 h-3.5 text-amber-600" />
          <span>Bedtime: {format12Hour(profile.targetBedtime)} Hard Stop</span>
        </button>

        <button
          onClick={() => openSettingsModal(false)}
          className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-indigo-50 hover:bg-indigo-100/70 border border-indigo-200 text-indigo-800 text-xs font-semibold transition cursor-pointer"
        >
          <Cpu className="w-3.5 h-3.5 text-indigo-600" />
          <span>{isLiveGemini ? 'Engine: Gemini 2.5 Flash' : 'Engine: Local Heuristic'}</span>
        </button>
      </div>
    </header>
  );
};
