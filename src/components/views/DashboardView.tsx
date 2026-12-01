import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  CheckSquare,
  Clock,
  FileText,
  Flame,
  Moon,
  Network,
  Play,
  Sparkles,
  Timer,
} from 'lucide-react';
import { useScholar } from '../../context/ScholarContext';
import { SUBJECT_LABELS } from '../../data/presets';
import { format12Hour, getTodayIso } from '../../utils/format';

export const DashboardView: React.FC = () => {
  const {
    profile,
    assignments,
    navigate,
    toggleMicroTask,
    setSelectedAssignmentId,
    setFocusedTaskLabel,
  } = useScholar();

  const todayIso = getTodayIso();
  const firstName = (profile.name.trim().split(/\s+/)[0] || 'Scholar');

  // Today's scheduled subtasks (plus fallback to earliest pending subtasks so queue is actionable)
  const allPendingTasks = assignments.flatMap((asg) =>
    asg.subtasks
      .filter((s) => !s.completed)
      .map((s) => ({
        assignment: asg,
        subtask: s,
      }))
  );

  const todayTasks = allPendingTasks.filter((item) => item.subtask.scheduledDate <= todayIso);
  const queueTasks = (todayTasks.length > 0 ? todayTasks : allPendingTasks).slice(0, 5);
  const tonightMinutes = queueTasks.reduce((acc, item) => acc + item.subtask.durationMinutes, 0);

  const uniqueSubjects = new Set(assignments.map((a) => a.subject)).size;

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="saas-card p-6 bg-gradient-to-r from-white via-indigo-50/40 to-white flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-xl">
          <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
            High School Study Companion
          </span>
          <h2 className="text-2xl md:text-3xl font-extrabold text-[#172033] tracking-tight">
            What would you like to study today?
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            Welcome back, <span className="font-semibold text-slate-700">{firstName}</span>. Choose a primary action below to instantly generate flashcards, break down homework into micro-tasks, or organize your evening study window before your{' '}
            <span className="font-semibold text-slate-700">
              {format12Hour(profile.targetBedtime)} bedtime
            </span>
            .
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => navigate('flashcards')}
            className="px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition flex items-center space-x-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Create Flashcards</span>
          </button>
          <button
            onClick={() => navigate('progress')}
            className="px-4 py-2.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold transition flex items-center space-x-2 cursor-pointer"
          >
            <Timer className="w-4 h-4 text-indigo-600" />
            <span>Focus Sprint</span>
          </button>
        </div>
      </div>

      {/* 4 Primary Student Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          onClick={() => navigate('flashcards')}
          className="saas-card p-5 text-left flex flex-col justify-between hover:border-indigo-400 hover:shadow-md transition cursor-pointer group"
        >
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#172033] group-hover:text-indigo-600 transition">
                Create Flashcards
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Generate active-recall flashcards on any topic or unit in seconds.
              </p>
            </div>
          </div>
          <div className="pt-4 mt-2 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-indigo-600 w-full">
            <span>Start Generator</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </button>

        <button
          onClick={() => navigate('assignments')}
          className="saas-card p-5 text-left flex flex-col justify-between hover:border-amber-400 hover:shadow-md transition cursor-pointer group"
        >
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 group-hover:bg-amber-600 group-hover:text-white transition">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#172033] group-hover:text-amber-600 transition">
                Break Down Homework
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Turn big, overwhelming assignments into manageable 15–35m tasks.
              </p>
            </div>
          </div>
          <div className="pt-4 mt-2 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-amber-600 w-full">
            <span>Deconstruct</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </button>

        <button
          onClick={() => navigate('planner')}
          className="saas-card p-5 text-left flex flex-col justify-between hover:border-emerald-400 hover:shadow-md transition cursor-pointer group"
        >
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#172033] group-hover:text-emerald-600 transition">
                Plan My Study Time
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Schedule homework around sports, clubs, dinner, and your bedtime.
              </p>
            </div>
          </div>
          <div className="pt-4 mt-2 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-emerald-600 w-full">
            <span>View Schedule</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </button>

        <button
          onClick={() => navigate('quizzes')}
          className="saas-card p-5 text-left flex flex-col justify-between hover:border-purple-400 hover:shadow-md transition cursor-pointer group"
        >
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600 group-hover:bg-purple-600 group-hover:text-white transition">
              <CheckSquare className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#172033] group-hover:text-purple-600 transition">
                Test My Knowledge
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Take diagnostic practice quizzes with instant, step-by-step explanations.
              </p>
            </div>
          </div>
          <div className="pt-4 mt-2 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-purple-600 w-full">
            <span>Practice Quiz</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </button>
      </div>

      {/* 4 Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="saas-card p-4 flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 shrink-0">
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-500 font-medium">Study Streak</div>
            <div className="text-base font-extrabold text-[#172033]">
              {profile.streakDays} Days Active
            </div>
          </div>
        </div>

        <div className="saas-card p-4 flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-500 font-medium">Tonight&apos;s Workload</div>
            <div className="text-base font-extrabold text-[#172033]">{tonightMinutes} Mins</div>
          </div>
        </div>

        <div className="saas-card p-4 flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-500 font-medium">Active Courses</div>
            <div className="text-base font-extrabold text-[#172033]">{uniqueSubjects} Courses</div>
          </div>
        </div>

        <div className="saas-card p-4 flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600 shrink-0">
            <Moon className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-500 font-medium">Bedtime Cutoff</div>
            <div className="text-base font-extrabold text-[#172033]">
              {format12Hour(profile.targetBedtime)}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Split: Focus Queue & Sidebar Widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Today's Priority Focus Queue */}
        <div className="lg:col-span-7 saas-card p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-[#172033]">Today&apos;s Priority Focus Queue</h3>
              <p className="text-[11px] text-slate-500">
                Check off micro-tasks to earn +30 XP (strictly awarded once per task).
              </p>
            </div>
            <button
              onClick={() => navigate('progress')}
              className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold cursor-pointer"
            >
              Open Focus Studio →
            </button>
          </div>

          {queueTasks.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              All scheduled micro-tasks are complete! Enjoy your evening or add a new assignment.
            </div>
          ) : (
            <div className="space-y-2.5">
              {queueTasks.map(({ assignment, subtask }) => (
                <div
                  key={subtask.id}
                  className="p-3.5 rounded-xl bg-slate-50/70 hover:bg-slate-50 border border-slate-200/80 flex items-start justify-between gap-3 transition"
                >
                  <div className="flex items-start space-x-3 min-w-0">
                    <button
                      onClick={() => toggleMicroTask(assignment.id, subtask.id)}
                      className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition cursor-pointer ${
                        subtask.completed
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-white border-slate-300 hover:border-indigo-500'
                      }`}
                      aria-label={`Complete ${subtask.title}`}
                    >
                      {subtask.completed && <Check className="w-3.5 h-3.5" />}
                    </button>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <span
                          className={`badge-${assignment.subject} text-[10px] font-bold px-2 py-0.5 rounded-full`}
                        >
                          {SUBJECT_LABELS[assignment.subject]}
                        </span>
                        <span
                          className={`load-${subtask.cognitiveLoad} text-[10px] font-bold px-1.5 py-0.5 rounded`}
                        >
                          {subtask.cognitiveLoad} Focus
                        </span>
                        <span className="text-[11px] font-mono text-slate-500">
                          {subtask.scheduledSlot} ({subtask.durationMinutes}m)
                        </span>
                      </div>
                      <div className="text-xs font-bold text-[#172033]">{subtask.title}</div>
                      <div className="text-[11px] text-slate-500 truncate">{assignment.title}</div>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setFocusedTaskLabel(`${subtask.title} (${assignment.title})`);
                      navigate('progress');
                    }}
                    className="shrink-0 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-semibold flex items-center space-x-1 transition cursor-pointer"
                  >
                    <Play className="w-3 h-3" />
                    <span>Focus</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Upcoming Assignments & AI Swarm Status */}
        <div className="lg:col-span-5 space-y-5">
          <div className="saas-card p-5 space-y-3.5">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-sm font-bold text-[#172033]">Upcoming Assignments</h3>
              <button
                onClick={() => navigate('assignments')}
                className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold cursor-pointer"
              >
                Manage All →
              </button>
            </div>

            <div className="space-y-2.5">
              {assignments.slice(0, 4).map((asg) => {
                const done = asg.subtasks.filter((s) => s.completed).length;
                const total = asg.subtasks.length;
                const pct = total > 0 ? Math.round((done / total) * 100) : 0;

                return (
                  <button
                    key={asg.id}
                    onClick={() => {
                      setSelectedAssignmentId(asg.id);
                      navigate('flashcards');
                    }}
                    className="w-full text-left p-3 rounded-xl bg-slate-50 hover:bg-indigo-50/40 border border-slate-200/80 transition cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span
                        className={`badge-${asg.subject} text-[10px] font-bold px-2 py-0.5 rounded-full`}
                      >
                        {SUBJECT_LABELS[asg.subject]}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">Due {asg.dueDate}</span>
                    </div>
                    <div className="text-xs font-bold text-[#172033] truncate">{asg.title}</div>
                    <div className="mt-2 flex items-center space-x-2">
                      <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-600 rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-mono text-slate-500">
                        {done}/{total}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="agent-panel-tinted p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Network className="w-4 h-4 text-indigo-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-950">
                  AI Swarm Status
                </h3>
              </div>
              <button
                onClick={() => navigate('swarm')}
                className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold cursor-pointer"
              >
                Live Monitor →
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              {[
                { name: 'Task Architect', role: 'Deconstruction' },
                { name: 'Temporal Strategist', role: 'Bedtime Defense' },
                { name: 'Concept Coach', role: 'Active Recall' },
                { name: 'Standup Coach', role: 'Focus & XP' },
              ].map((a) => (
                <div
                  key={a.name}
                  className="bg-white/90 border border-indigo-100 rounded-lg p-2.5 flex items-center justify-between"
                >
                  <div>
                    <div className="font-bold text-[#172033]">{a.name}</div>
                    <div className="text-[10px] text-slate-500">{a.role}</div>
                  </div>
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
