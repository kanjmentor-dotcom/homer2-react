import React, { useEffect, useState } from 'react';
import { Moon, X } from 'lucide-react';
import { useScholar } from '../../context/ScholarContext';

export const BedtimeModal: React.FC = () => {
  const { bedtimeModalOpen, setBedtimeModalOpen, profile, updateProfile } = useScholar();
  const [bedtime, setBedtime] = useState(profile.targetBedtime);
  const [startTime, setStartTime] = useState(profile.studyStartTime);

  useEffect(() => {
    if (bedtimeModalOpen) {
      setBedtime(profile.targetBedtime);
      setStartTime(profile.studyStartTime);
    }
  }, [bedtimeModalOpen, profile]);

  if (!bedtimeModalOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      targetBedtime: bedtime,
      studyStartTime: startTime,
    });
    setBedtimeModalOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) setBedtimeModalOpen(false);
      }}
    >
      <form
        onSubmit={handleSave}
        className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center space-x-2">
            <Moon className="w-4 h-4 text-amber-500" />
            <h3 className="text-sm font-bold text-slate-900">Bedtime Defense Configuration</h3>
          </div>
          <button
            type="button"
            onClick={() => setBedtimeModalOpen(false)}
            className="text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3.5 text-xs">
          <div>
            <label htmlFor="modal-bedtime" className="block font-semibold text-slate-700 mb-1">
              Target Bedtime Hard Stop
            </label>
            <input
              id="modal-bedtime"
              type="time"
              value={bedtime}
              onChange={(e) => setBedtime(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-indigo-600 transition shadow-sm"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              The Temporal Strategist strictly prevents homework micro-tasks from being scheduled past this hour.
            </p>
          </div>

          <div>
            <label htmlFor="modal-starttime" className="block font-semibold text-slate-700 mb-1">
              After-School Study Start Time
            </label>
            <input
              id="modal-starttime"
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-indigo-600 transition shadow-sm"
            />
          </div>
        </div>

        <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition cursor-pointer"
          >
            Update Bedtime Defense
          </button>
        </div>
      </form>
    </div>
  );
};
