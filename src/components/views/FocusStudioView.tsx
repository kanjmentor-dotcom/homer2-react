import React from 'react';
import {
  Award,
  Check,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useScholar } from '../../context/ScholarContext';
import { SUBJECT_LABELS } from '../../data/presets';
import { formatTimerClock, getTodayIso } from '../../utils/format';

export const FocusStudioView: React.FC = () => {
  const {
    profile,
    assignments,
    toggleMicroTask,
    pomodoroMode,
    pomodoroTimeLeft,
    isPomodoroRunning,
    focusedTaskLabel,
    setFocusedTaskLabel,
    setPomodoroMode,
    togglePomodoroRunning,
    resetPomodoro,
    isPinkNoisePlaying,
    pinkNoiseVolume,
    togglePinkNoise,
    setPinkNoiseVolume,
  } = useScholar();

  const totalSec = pomodoroMode === 'focus' ? 25 * 60 : 5 * 60;
  const progress = (totalSec - pomodoroTimeLeft) / totalSec;
  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);

  const todayIso = getTodayIso();
  const allSubtasks = assignments.flatMap((asg) =>
    asg.subtasks.map((sub) => ({ assignment: asg, subtask: sub }))
  );
  const completedCount = allSubtasks.filter((x) => x.subtask.completed).length;
  const todayPending = allSubtasks.filter(
    (x) => !x.subtask.completed && x.subtask.scheduledDate <= todayIso
  );
  const displayQueue =
    todayPending.length > 0
      ? todayPending
      : allSubtasks.filter((x) => !x.subtask.completed).slice(0, 5);

  const xpPct = Math.min(100, Math.round((profile.currentXP / Math.max(1, profile.targetXP)) * 100));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Pomodoro Focus Timer Studio */}
        <div className="lg:col-span-6 saas-card p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#172033]">Pomodoro Focus Studio</h2>
              <p className="text-xs text-slate-500">
                25-minute deep work sprints with restorative 5-minute breaks.
              </p>
            </div>
            <div className="inline-flex p-1 rounded-lg bg-slate-100 text-xs">
              <button
                onClick={() => setPomodoroMode('focus')}
                className={`px-3 py-1.5 rounded-md font-semibold transition cursor-pointer ${
                  pomodoroMode === 'focus'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Focus 25m
              </button>
              <button
                onClick={() => setPomodoroMode('break')}
                className={`px-3 py-1.5 rounded-md font-semibold transition cursor-pointer ${
                  pomodoroMode === 'break'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Break 5m
              </button>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-100 text-xs">
            <span className="font-bold text-indigo-800">Active Sprint Target: </span>
            <span className="text-slate-700">{focusedTaskLabel}</span>
          </div>

          {/* Circular SVG Countdown */}
          <div className="pomodoro-timer-box py-6 flex flex-col items-center justify-center space-y-4">
            <div className="relative flex items-center justify-center">
              <svg className="w-52 h-52 -rotate-90">
                <circle
                  cx="104"
                  cy="104"
                  r={radius}
                  stroke="#c7d2fe"
                  strokeWidth="10"
                  fill="transparent"
                />
                <circle
                  cx="104"
                  cy="104"
                  r={radius}
                  stroke={pomodoroMode === 'focus' ? '#4f46e5' : '#059669'}
                  strokeWidth="10"
                  fill="transparent"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-300"
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <div className="text-4xl font-extrabold font-mono text-[#172033] tracking-tight">
                  {formatTimerClock(pomodoroTimeLeft)}
                </div>
                <div className="text-[11px] uppercase tracking-wider font-semibold text-indigo-700 mt-1">
                  {pomodoroMode === 'focus' ? 'Deep Focus' : 'Rest Break'}
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <button
                onClick={togglePomodoroRunning}
                className={`px-6 py-2.5 rounded-xl text-xs font-bold text-white shadow-sm flex items-center space-x-2 transition cursor-pointer ${
                  isPomodoroRunning
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-indigo-600 hover:bg-indigo-700'
                }`}
              >
                {isPomodoroRunning ? (
                  <>
                    <Pause className="w-4 h-4" />
                    <span>Pause Sprint</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    <span>Start Focus Sprint</span>
                  </>
                )}
              </button>
              <button
                onClick={resetPomodoro}
                className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 flex items-center space-x-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Algorithmic Pink Noise Controls */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                {isPinkNoisePlaying ? (
                  <Volume2 className="w-5 h-5 text-indigo-600" />
                ) : (
                  <VolumeX className="w-5 h-5 text-slate-400" />
                )}
                <div>
                  <div className="text-xs font-bold text-[#172033]">
                    Algorithmic Pink Noise (Web Audio API)
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Offline 1/f ambient soundscape to mask household distractions.
                  </div>
                </div>
              </div>

              <button
                onClick={togglePinkNoise}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                  isPinkNoisePlaying
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {isPinkNoisePlaying ? 'Playing' : 'Off'}
              </button>
            </div>

            <div className="flex items-center space-x-3 text-xs">
              <span className="text-[11px] text-slate-500">Volume</span>
              <input
                type="range"
                min={0.05}
                max={0.8}
                step={0.05}
                value={pinkNoiseVolume}
                onChange={(e) => setPinkNoiseVolume(Number(e.target.value))}
                className="flex-1 accent-indigo-600"
              />
              {isPinkNoisePlaying && (
                <div className="flex items-end space-x-0.5 h-4">
                  <span className="sound-bar" />
                  <span className="sound-bar" />
                  <span className="sound-bar" />
                  <span className="sound-bar" />
                  <span className="sound-bar" />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Gamification Progress & Tonight's Checklist */}
        <div className="lg:col-span-6 space-y-5">
          <div className="saas-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Award className="w-5 h-5 text-indigo-600" />
                <h3 className="text-sm font-bold text-[#172033]">Scholar Mastery Ledger</h3>
              </div>
              <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
                <Flame className="w-3.5 h-3.5" />
                <span>{profile.streakDays}-Day Streak</span>
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xl font-extrabold text-indigo-700">Lvl {profile.level}</div>
                <div className="text-[10px] uppercase font-semibold text-slate-500">Rank</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xl font-extrabold text-emerald-700">{completedCount}</div>
                <div className="text-[10px] uppercase font-semibold text-slate-500">
                  Steps Completed
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xl font-extrabold text-[#172033]">
                  {profile.currentXP}/{profile.targetXP}
                </div>
                <div className="text-[10px] uppercase font-semibold text-slate-500">XP Progress</div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                <span>Progress to Level {profile.level + 1}</span>
                <span className="font-mono font-bold text-indigo-700">{xpPct}%</span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                <div
                  className="h-full bg-indigo-600 rounded-full transition-all duration-300"
                  style={{ width: `${xpPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="saas-card p-6 space-y-3.5">
            <h3 className="text-sm font-bold text-[#172033]">Tonight&apos;s Scheduled Micro-Tasks</h3>
            {displayQueue.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 rounded-xl">
                Every task is checked off! Great work today.
              </div>
            ) : (
              <div className="space-y-2.5">
                {displayQueue.map(({ assignment, subtask }) => (
                  <div
                    key={subtask.id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-start space-x-2.5 min-w-0">
                      <button
                        onClick={() => toggleMicroTask(assignment.id, subtask.id)}
                        className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer ${
                          subtask.completed
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'bg-white border-slate-300 hover:border-indigo-500'
                        }`}
                      >
                        {subtask.completed && <Check className="w-3.5 h-3.5" />}
                      </button>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <span
                            className={`badge-${assignment.subject} text-[9px] font-bold px-1.5 py-0.5 rounded-full`}
                          >
                            {SUBJECT_LABELS[assignment.subject]}
                          </span>
                          <span className="text-[10px] font-mono text-slate-500">
                            {subtask.durationMinutes}m • +30 XP
                          </span>
                        </div>
                        <div className="text-xs font-bold text-[#172033] truncate">
                          {subtask.title}
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => setFocusedTaskLabel(`${subtask.title} (${assignment.title})`)}
                      className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 shrink-0 cursor-pointer"
                    >
                      Select
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
