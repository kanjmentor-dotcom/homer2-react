import React, { useState } from 'react';
import { CalendarPlus, X } from 'lucide-react';
import { useScholar } from '../../context/ScholarContext';
import { DAY_NAMES } from '../../data/presets';
import type { ConstraintCategory } from '../../types/scholar';

export const CommitmentModal: React.FC = () => {
  const { commitmentModalOpen, setCommitmentModalOpen, addConstraint } = useScholar();
  const [name, setName] = useState('');
  const [dayOfWeek, setDayOfWeek] = useState(2);
  const [startTime, setStartTime] = useState('15:45');
  const [endTime, setEndTime] = useState('17:30');
  const [category, setCategory] = useState<ConstraintCategory>('Athletics');

  if (!commitmentModalOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addConstraint({
      name: name.trim(),
      dayOfWeek,
      startTime,
      endTime,
      category,
    });
    setName('');
    setCommitmentModalOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) setCommitmentModalOpen(false);
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center space-x-2">
            <CalendarPlus className="w-4 h-4 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900">Add Recurring Commitment</h3>
          </div>
          <button
            type="button"
            onClick={() => setCommitmentModalOpen(false)}
            className="text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label htmlFor="ec-name" className="block font-semibold text-slate-700 mb-1">
              Commitment Name
            </label>
            <input
              id="ec-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Varsity Soccer Practice or Band Rehearsal"
              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-indigo-600 transition shadow-sm"
            />
          </div>

          <div>
            <label htmlFor="ec-day" className="block font-semibold text-slate-700 mb-1">
              Day of Week
            </label>
            <select
              id="ec-day"
              value={dayOfWeek}
              onChange={(e) => setDayOfWeek(Number(e.target.value))}
              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-indigo-600 transition shadow-sm"
            >
              {DAY_NAMES.map((day, idx) => (
                <option key={day} value={idx}>
                  {day}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ec-start" className="block font-semibold text-slate-700 mb-1">
                Start Time
              </label>
              <input
                id="ec-start"
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-indigo-600 transition shadow-sm"
              />
            </div>
            <div>
              <label htmlFor="ec-end" className="block font-semibold text-slate-700 mb-1">
                End Time
              </label>
              <input
                id="ec-end"
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-indigo-600 transition shadow-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ec-cat" className="block font-semibold text-slate-700 mb-1">
              Category
            </label>
            <select
              id="ec-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as ConstraintCategory)}
              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-indigo-600 transition shadow-sm"
            >
              <option value="Athletics">Athletics</option>
              <option value="Club">Club / Activity</option>
              <option value="Routine">Family / Routine</option>
              <option value="Work">Part-time Job</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition cursor-pointer"
          >
            Save Commitment
          </button>
        </div>
      </form>
    </div>
  );
};
