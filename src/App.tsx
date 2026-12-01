import React from 'react';
import { Sidebar } from './components/layout/Sidebar';
import { TopHeader } from './components/layout/TopHeader';
import { BedtimeModal } from './components/modals/BedtimeModal';
import { CommitmentModal } from './components/modals/CommitmentModal';
import { SettingsModal } from './components/modals/SettingsModal';
import { AssignmentsView } from './components/views/AssignmentsView';
import { DashboardView } from './components/views/DashboardView';
import { FocusStudioView } from './components/views/FocusStudioView';
import { PlannerView } from './components/views/PlannerView';
import { StudyHallView } from './components/views/StudyHallView';
import { SwarmMonitorView } from './components/views/SwarmMonitorView';
import { ScholarProvider, useScholar } from './context/ScholarContext';

const AppShell: React.FC = () => {
  const { activeView, toast } = useScholar();

  const renderActiveView = () => {
    switch (activeView) {
      case 'assignments':
        return <AssignmentsView />;
      case 'planner':
        return <PlannerView />;
      case 'flashcards':
      case 'quizzes':
      case 'unstuck':
        return <StudyHallView />;
      case 'progress':
        return <FocusStudioView />;
      case 'swarm':
        return <SwarmMonitorView />;
      case 'dashboard':
      default:
        return <DashboardView />;
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F1F4F9] text-[#172033]">
      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0">
        <TopHeader />

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {renderActiveView()}
        </main>
      </div>

      {/* Global Modals */}
      <SettingsModal />
      <BedtimeModal />
      <CommitmentModal />

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl shadow-lg text-xs font-semibold text-white transition-all ${
            toast.tone === 'emerald'
              ? 'bg-emerald-600'
              : toast.tone === 'amber'
              ? 'bg-amber-600'
              : 'bg-indigo-600'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
};

export const App: React.FC = () => (
  <ScholarProvider>
    <AppShell />
  </ScholarProvider>
);

export default App;
