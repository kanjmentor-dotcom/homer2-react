import React from 'react';
import {
  Activity,
  CalendarRange,
  Check,
  Clock,
  Moon,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useScholar } from '../../context/ScholarContext';
import { DAY_NAMES, DAY_SHORT, SUBJECT_LABELS } from '../../data/presets';
import { format12Hour } from '../../utils/format';

export const PlannerView: React.FC = () => {
  const {
    profile,
    constraints,
    assignments,
    deleteConstraint,
    toggleMicroTask,
    setBedtimeModalOpen,
    setCommitmentModalOpen,
  } = useScholar();

  const nextFiveDays = Array.from({ length: 5 }, (_, idx) => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + idx);
    const iso = d.toISOString().split('T')[0];
    const dayOfWeek = d.getDay();
    const dayCommitments = constraints.filter((c) => c.dayOfWeek === dayOfWeek);
    const dayTasks = assignments.flatMap((asg) =>
      asg.subtasks
        .filter((sub) => sub.scheduledDate === iso)
        .map((sub) => ({ assignment: asg, subtask: sub }))
    );

    return {
      iso,
      label: idx === 0 ? `Today (${DAY_SHORT[dayOfWeek]})` : `${DAY_NAMES[dayOfWeek]}`,
      dateShort: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      dayCommitments,
      dayTasks,
      totalStudyMins: dayTasks.reduce((sum, t) => sum + t.subtask.durationMinutes, 0),
    };
  });

  return (
    <div className="space-y-6">
      {/* Bedtime Defense Banner */}
      <div className="saas-card p-6 bg-gradient-to-r from-white via-amber-50/30 to-white flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-xl">
          <div className="flex items-center space-x-2 text-amber-700 text-xs font-bold uppercase tracking-wider">
            <Moon className="w-4 h-4" />
            <span>Temporal Strategist Engine</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Extracurricular-Aware Evening Calendar
          </h2>
          <p className="text-xs text-slate-600">
            High cognitive load tasks are placed early in open study blocks. All work is strictly terminated before your{' '}
            <span className="font-bold text-amber-800">{format12Hour(profile.targetBedtime)}</span>{' '}
            bedtime cutoff (starting after{' '}
            <span className="font-semibold text-slate-800">
              {format12Hour(profile.studyStartTime)}
            </span>
            ).
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setCommitmentModalOpen(true)}
            className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition flex items-center space-x-1.5 shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Commitment</span>
          </button>
          <button
            onClick={() => setBedtimeModalOpen(true)}
            className="px-3.5 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold transition flex items-center space-x-1.5 shadow-sm cursor-pointer"
          >
            <Clock className="w-4 h-4 text-slate-500" />
            <span>Bedtime Settings</span>
          </button>
        </div>
      </div>

      {/* Recurring Commitments Grid */}
      <div className="saas-card p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center space-x-2">
            <Activity className="w-4 h-4 text-indigo-600" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              Recurring Commitments & Routine ({constraints.length})
            </h3>
          </div>
          <span className="text-[11px] text-slate-400">Sports, clubs, family dinner</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {constraints.map((ec) => (
            <div
              key={ec.id}
              className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="flex items-center space-x-1.5 mb-0.5">
                  <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800">
                    {DAY_SHORT[ec.dayOfWeek]}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-500">{ec.category}</span>
                </div>
                <div className="text-xs font-bold text-[#172033] truncate">{ec.name}</div>
                <div className="text-[11px] font-mono text-slate-500">
                  {format12Hour(ec.startTime)} – {format12Hour(ec.endTime)}
                </div>
              </div>
              <button
                onClick={() => deleteConstraint(ec.id)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                aria-label={`Remove ${ec.name}`}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* 5-Day Evening Timeline */}
      <div className="saas-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex items-center space-x-2">
            <CalendarRange className="w-4 h-4 text-indigo-600" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              5-Day Evening Time-Blocking Timeline
            </h3>
          </div>
          <div className="flex items-center space-x-1.5 text-xs text-emerald-700 font-medium">
            <ShieldCheck className="w-4 h-4" />
            <span>Zero Overlaps • Hard Stop: {format12Hour(profile.targetBedtime)}</span>
          </div>
        </div>

        <div className="space-y-3.5">
          {nextFiveDays.map((day) => (
            <div
              key={day.iso}
              className="p-4 rounded-xl bg-slate-50/70 border border-slate-200 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center space-x-2">
                  <span className="text-sm font-bold text-[#172033]">{day.label}</span>
                  <span className="text-xs text-slate-500">{day.dateShort}</span>
                </div>
                <div className="flex items-center space-x-2 text-[11px]">
                  <span className="font-mono text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100 font-semibold">
                    {day.totalStudyMins} mins study
                  </span>
                  <span className="font-mono text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 font-semibold">
                    Stop: {format12Hour(profile.targetBedtime)}
                  </span>
                </div>
              </div>

              {/* Commitments strip */}
              {day.dayCommitments.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {day.dayCommitments.map((c) => (
                    <span
                      key={c.id}
                      className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-200/70 text-slate-700 font-medium"
                    >
                      Blocked: <strong>{c.name}</strong> ({format12Hour(c.startTime)}–
                      {format12Hour(c.endTime)})
                    </span>
                  ))}
                </div>
              )}

              {/* Scheduled Micro-Tasks */}
              {day.dayTasks.length === 0 ? (
                <div className="text-xs text-slate-400 italic">
                  Open evening — no micro-tasks scheduled yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {day.dayTasks.map(({ assignment, subtask }) => (
                    <div
                      key={subtask.id}
                      className="p-3 rounded-lg bg-white border border-slate-200 flex items-start space-x-2.5"
                    >
                      <button
                        onClick={() => toggleMicroTask(assignment.id, subtask.id)}
                        className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 cursor-pointer ${
                          subtask.completed
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'bg-white border-slate-300'
                        }`}
                      >
                        {subtask.completed && <Check className="w-3 h-3" />}
                      </button>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                          <span
                            className={`badge-${assignment.subject} text-[9px] font-bold px-1.5 py-0.5 rounded-full`}
                          >
                            {SUBJECT_LABELS[assignment.subject]}
                          </span>
                          <span className="text-[10px] font-mono text-slate-500">
                            {subtask.scheduledSlot}
                          </span>
                        </div>
                        <div
                          className={`text-xs font-semibold ${
                            subtask.completed ? 'line-through text-slate-400' : 'text-[#172033]'
                          }`}
                        >
                          {subtask.title}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
