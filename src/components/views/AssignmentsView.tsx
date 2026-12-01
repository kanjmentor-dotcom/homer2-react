import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  FilePlus,
  Loader2,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react';
import { useScholar } from '../../context/ScholarContext';
import { DEMO_PRESETS, SUBJECT_LABELS } from '../../data/presets';
import type { SubjectKey } from '../../types/scholar';
import { countWords } from '../../utils/format';

const defaultDueDate = () =>
  new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

export const AssignmentsView: React.FC = () => {
  const {
    assignments,
    isSwarmRunning,
    runSwarmIngestion,
    toggleMicroTask,
    deleteAssignment,
    setSelectedAssignmentId,
    navigate,
  } = useScholar();

  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState<SubjectKey>('apush');
  const [dueDate, setDueDate] = useState<string>(defaultDueDate());
  const [rawPrompt, setRawPrompt] = useState('');
  const [formError, setFormError] = useState('');
  const [expandedId, setExpandedId] = useState<string>(assignments[0]?.id ?? '');

  const words = countWords(rawPrompt);

  const handleApplyPreset = (presetKey: string) => {
    const preset = DEMO_PRESETS.find((p) => p.key === presetKey);
    if (!preset) return;
    setTitle(preset.title);
    setSubject(preset.subject);
    setDueDate(
      new Date(Date.now() + preset.daysOffset * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    );
    setRawPrompt(preset.prompt);
    setFormError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Please enter an assignment title.');
      return;
    }
    if (words < 10) {
      setFormError('Please enter at least 10 words of instructions so the Task Architect can deconstruct it.');
      return;
    }
    setFormError('');
    const created = await runSwarmIngestion({
      title: title.trim(),
      subject,
      dueDate,
      rawPrompt: rawPrompt.trim(),
    });
    setExpandedId(created.id);
    setTitle('');
    setRawPrompt('');
  };

  return (
    <div className="space-y-6">
      {/* Presets Bar */}
      <div className="saas-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-4 h-4 text-indigo-600" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              High School Demonstration Presets
            </h3>
          </div>
          <span className="text-[11px] text-slate-500">
            Click to instantly populate assignment scope:
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          {DEMO_PRESETS.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => handleApplyPreset(p.key)}
              className={`text-left p-3 rounded-xl border transition cursor-pointer ${p.accentClasses}`}
            >
              <div className="font-bold text-xs">
                {p.emoji} {p.label}
              </div>
              <div className="text-[11px] opacity-80 truncate">{p.shortDesc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Ingestion Form + Active Portfolio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Ingestion Form */}
        <div className="lg:col-span-5 saas-card p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <FilePlus className="w-4 h-4 text-indigo-600" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                Assignment Ingestion
              </h3>
            </div>
            <span className="text-[10px] text-indigo-700 font-mono px-2 py-0.5 rounded bg-indigo-50 border border-indigo-100">
              Task Architect
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label htmlFor="asg-title" className="block text-xs font-semibold text-slate-700 mb-1">
                Assignment Title
              </label>
              <input
                id="asg-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Cellular Respiration & Fermentation Lab Report"
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 transition shadow-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="asg-subject" className="block text-xs font-semibold text-slate-700 mb-1">
                  Course / Subject
                </label>
                <select
                  id="asg-subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value as SubjectKey)}
                  className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 transition shadow-sm"
                >
                  <option value="apush">AP U.S. History (Amber)</option>
                  <option value="bio">AP Biology (Emerald)</option>
                  <option value="math">AP Calculus (Cyan)</option>
                  <option value="lit">AP English Literature (Purple)</option>
                  <option value="chem">AP Chemistry (Rose)</option>
                  <option value="general">General Honors / Coursework</option>
                </select>
              </div>
              <div>
                <label htmlFor="asg-due" className="block text-xs font-semibold text-slate-700 mb-1">
                  Target Due Date
                </label>
                <input
                  id="asg-due"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 transition shadow-sm"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label htmlFor="asg-prompt" className="block text-xs font-semibold text-slate-700">
                  Raw Prompt / Syllabus / Rubric Instructions
                </label>
                <span
                  className={`text-[10px] font-mono ${
                    words >= 10 ? 'text-emerald-600 font-semibold' : 'text-slate-400'
                  }`}
                >
                  {words} words (min 10)
                </span>
              </div>
              <textarea
                id="asg-prompt"
                rows={5}
                value={rawPrompt}
                onChange={(e) => setRawPrompt(e.target.value)}
                placeholder="Paste your teacher's prompt, syllabus blurb, or rubric details here..."
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 transition shadow-sm"
              />
            </div>

            {formError && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {formError}
              </div>
            )}

            <button
              type="submit"
              disabled={isSwarmRunning}
              className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-bold shadow-sm transition flex items-center justify-center space-x-2 cursor-pointer"
            >
              {isSwarmRunning ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Running 4-Agent Swarm...</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  <span>Deconstruct & Auto-Schedule with 4-Agent Swarm</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Portfolio List */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#172033]">
              Active Assignment Roadmaps ({assignments.length})
            </h3>
            <span className="text-[11px] text-slate-500">Click an assignment to inspect subtasks & traps</span>
          </div>

          {assignments.map((asg) => {
            const isExpanded = expandedId === asg.id;
            const completedCount = asg.subtasks.filter((s) => s.completed).length;
            const totalCount = asg.subtasks.length;
            const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

            return (
              <div key={asg.id} className="saas-card overflow-hidden">
                <div
                  onClick={() => setExpandedId(isExpanded ? '' : asg.id)}
                  className="p-4 flex items-start justify-between gap-3 cursor-pointer hover:bg-slate-50/70 transition"
                >
                  <div className="min-w-0 space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`badge-${asg.subject} text-[10px] font-bold px-2 py-0.5 rounded-full`}
                      >
                        {SUBJECT_LABELS[asg.subject]}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500">Due {asg.dueDate}</span>
                      <span className="text-[11px] font-mono text-slate-500">
                        • {asg.totalEstimatedMinutes}m total
                      </span>
                      {asg.status === 'completed' && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                          Completed
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm font-bold text-[#172033]">{asg.title}</h4>
                    <div className="flex items-center space-x-2 max-w-sm">
                      <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-600 rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-mono text-slate-500">
                        {completedCount}/{totalCount} ({pct}%)
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedAssignmentId(asg.id);
                        navigate('flashcards');
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-semibold flex items-center space-x-1 cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Study</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteAssignment(asg.id);
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                      aria-label={`Delete ${asg.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="px-4 pb-4 pt-3 border-t border-slate-100 space-y-4 bg-slate-50/40">
                    {/* Subtasks */}
                    <div className="space-y-2">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Deconstructed Micro-Tasks
                      </div>
                      {asg.subtasks.map((sub) => (
                        <div
                          key={sub.id}
                          className="p-3 rounded-xl bg-white border border-slate-200 flex items-start space-x-3"
                        >
                          <button
                            type="button"
                            onClick={() => toggleMicroTask(asg.id, sub.id)}
                            className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition cursor-pointer ${
                              sub.completed
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : 'bg-white border-slate-300 hover:border-indigo-500'
                            }`}
                          >
                            {sub.completed && <Check className="w-3.5 h-3.5" />}
                          </button>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                              <span
                                className={`text-xs font-bold ${
                                  sub.completed ? 'line-through text-slate-400' : 'text-[#172033]'
                                }`}
                              >
                                {sub.sequenceOrder}. {sub.title}
                              </span>
                              <span
                                className={`load-${sub.cognitiveLoad} text-[10px] font-bold px-1.5 py-0.5 rounded`}
                              >
                                {sub.cognitiveLoad}
                              </span>
                              <span className="text-[10px] font-mono text-slate-500">
                                {sub.scheduledDate} • {sub.scheduledSlot} ({sub.durationMinutes}m)
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 leading-relaxed">
                              {sub.description}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Pitfalls */}
                    {asg.pitfalls.length > 0 && (
                      <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
                        <div className="flex items-center space-x-1.5 text-amber-900 font-bold text-xs">
                          <AlertTriangle className="w-4 h-4 text-amber-600" />
                          <span>Task Architect Pitfall Guards</span>
                        </div>
                        <ul className="space-y-1.5 text-[11px] text-amber-950">
                          {asg.pitfalls.map((pit, idx) => (
                            <li key={idx}>
                              <strong>Trap:</strong> {pit.trap} —{' '}
                              <span className="text-amber-800">{pit.mitigation}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
