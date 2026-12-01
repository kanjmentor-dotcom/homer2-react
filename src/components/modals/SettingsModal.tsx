import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw, Sparkles, X } from 'lucide-react';
import { useScholar } from '../../context/ScholarContext';

export const SettingsModal: React.FC = () => {
  const {
    settingsModalOpen,
    focusProfileNameOnOpen,
    closeSettingsModal,
    profile,
    updateProfile,
    resetDemoData,
  } = useScholar();

  const [name, setName] = useState(profile.name);
  const [grade, setGrade] = useState(profile.grade);
  const [apiKey, setApiKey] = useState(profile.geminiApiKey);
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (settingsModalOpen) {
      setName(profile.name);
      setGrade(profile.grade);
      setApiKey(profile.geminiApiKey);
      if (focusProfileNameOnOpen) {
        window.setTimeout(() => {
          nameInputRef.current?.focus();
          nameInputRef.current?.select();
        }, 40);
      }
    }
  }, [settingsModalOpen, focusProfileNameOnOpen, profile]);

  if (!settingsModalOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      name: name.trim() || profile.name,
      grade: grade.trim() || profile.grade,
      geminiApiKey: apiKey.trim(),
    });
    closeSettingsModal();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeSettingsModal();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <h3 className="text-sm font-bold text-slate-900">Profile & Engine Settings</h3>
          </div>
          <button
            type="button"
            onClick={closeSettingsModal}
            className="text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3.5 text-xs">
          <div className="p-3.5 rounded-xl bg-indigo-50/60 border border-indigo-100 space-y-2.5">
            <div className="font-bold text-slate-800">Student Profile</div>
            <div>
              <label htmlFor="setting-profile-name" className="block font-semibold text-slate-700 mb-1">
                Display Name
              </label>
              <input
                ref={nameInputRef}
                id="setting-profile-name"
                type="text"
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Alex Rivera"
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-900 text-xs focus:outline-none focus:border-indigo-600 transition shadow-sm"
              />
            </div>
            <div>
              <label htmlFor="setting-profile-grade" className="block font-semibold text-slate-700 mb-1">
                Grade / Subtitle
              </label>
              <input
                id="setting-profile-grade"
                type="text"
                maxLength={60}
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                placeholder="e.g. Junior • 6 AP/Honors"
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-900 text-xs focus:outline-none focus:border-indigo-600 transition shadow-sm"
              />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
            <div className="flex items-center justify-between font-semibold">
              <span className="text-emerald-700 font-bold">✓ Default: Local Heuristic Knowledge Base</span>
              <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-medium">
                Active
              </span>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              100% offline, zero-cost cognitive deconstruction with high-school AP knowledge bases (APUSH, AP Bio, AP Calc, AP Lit).
            </p>
          </div>

          <div>
            <label htmlFor="setting-gemini-key" className="block font-semibold text-slate-700 mb-1">
              Optional: Google Gemini API Key
            </label>
            <input
              id="setting-gemini-key"
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-900 font-mono text-xs focus:outline-none focus:border-indigo-600 transition shadow-sm"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Enables live Gemini 2.5 Flash inference for custom prompts. Stored strictly in your browser&apos;s local storage.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={() => {
              resetDemoData();
              closeSettingsModal();
            }}
            className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Demo Data</span>
          </button>

          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition cursor-pointer"
          >
            Save Settings
          </button>
        </div>
      </form>
    </div>
  );
};
