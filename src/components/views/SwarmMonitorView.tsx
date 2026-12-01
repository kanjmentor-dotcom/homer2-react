import React from 'react';
import {
  Brain,
  CalendarClock,
  Cpu,
  FileCode2,
  Network,
  Terminal,
  Timer,
  Trash2,
} from 'lucide-react';
import { useScholar } from '../../context/ScholarContext';
import type { AgentId } from '../../types/scholar';

export const SwarmMonitorView: React.FC = () => {
  const { profile, agentNodes, telemetry, clearTelemetry, navigate } = useScholar();
  const isLiveGemini = Boolean(profile.geminiApiKey.trim());

  const nodes: Array<{
    id: AgentId;
    title: string;
    subtitle: string;
    fr: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'architect',
      title: '1. Task Architect',
      subtitle: 'Deconstructs prompts into 15–35m tasks, cognitive load & pitfalls',
      fr: 'FR-1',
      icon: <FileCode2 className="w-5 h-5 text-indigo-600" />,
    },
    {
      id: 'strategist',
      title: '2. Temporal Strategist',
      subtitle: 'Balances extracurriculars & enforces hard-stop bedtime defense',
      fr: 'FR-2',
      icon: <CalendarClock className="w-5 h-5 text-amber-600" />,
    },
    {
      id: 'concept_coach',
      title: '3. Socratic Concept Coach',
      subtitle: 'Synthesizes 3D flashcards, diagnostic quizzes & ethical tutoring',
      fr: 'FR-3',
      icon: <Brain className="w-5 h-5 text-emerald-600" />,
    },
    {
      id: 'standup_coach',
      title: '4. Standup Coach',
      subtitle: 'Queues tonight\'s priorities, Pomodoro studio & single-award XP',
      fr: 'FR-4',
      icon: <Timer className="w-5 h-5 text-purple-600" />,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Engine Banner */}
      <div className="agent-panel-tinted p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center space-x-2 text-indigo-700 text-xs font-bold uppercase tracking-wider">
            <Network className="w-4 h-4" />
            <span>Multi-Agent Pipeline Observability (FR-5)</span>
          </div>
          <h2 className="text-lg font-bold text-[#172033]">Live 4-Agent Swarm Topology</h2>
          <p className="text-xs text-slate-600 flex items-center space-x-1.5">
            <Cpu className="w-3.5 h-3.5 text-indigo-600" />
            <span>
              {isLiveGemini
                ? 'Active Engine: Google Gemini 2.5 Flash Live API (with automatic Local Heuristic fallback)'
                : 'Active Engine: Local Heuristic Knowledge Base (100% offline, deterministic AP domain rules)'}
            </span>
          </p>
        </div>

        <button
          onClick={() => navigate('assignments')}
          className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition cursor-pointer"
        >
          Trigger Swarm in Assignments →
        </button>
      </div>

      {/* 4 Agent Nodes */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {nodes.map((node) => {
          const st = agentNodes[node.id];
          const badgeClass =
            st === 'thinking'
              ? 'bg-indigo-100 text-indigo-800 animate-pulse'
              : st === 'completed'
              ? 'bg-emerald-100 text-emerald-800'
              : st === 'error'
              ? 'bg-rose-100 text-rose-800'
              : 'bg-slate-100 text-slate-600';

          return (
            <div key={node.id} className={`agent-node status-${st} p-4 space-y-3`}>
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center">
                  {node.icon}
                </div>
                <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full ${badgeClass}`}>
                  {st}
                </span>
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-[#172033]">{node.title}</h3>
                  <span className="text-[10px] font-mono text-slate-400">{node.fr}</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{node.subtitle}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Streaming Telemetry Terminal */}
      <div className="terminal-stream p-5 space-y-3 shadow-lg">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center space-x-2 text-xs font-bold text-slate-200">
            <Terminal className="w-4 h-4 text-emerald-400" />
            <span>Swarm Telemetry Event Stream ({telemetry.length})</span>
          </div>
          <button
            onClick={clearTelemetry}
            className="text-[11px] text-slate-400 hover:text-white flex items-center space-x-1 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Logs</span>
          </button>
        </div>

        <div className="h-72 overflow-y-auto space-y-2 text-[11px] leading-relaxed pr-1">
          {telemetry.length === 0 ? (
            <div className="text-slate-500 italic">
              No telemetry events yet. Deconstruct an assignment to stream live agent handoffs.
            </div>
          ) : (
            telemetry.map((ev) => (
              <div key={ev.id} className="flex items-start space-x-2">
                <span className="text-slate-500 shrink-0">[{ev.timestamp}]</span>
                <span className="text-indigo-400 font-semibold shrink-0">[{ev.agentName}]</span>
                <span
                  className={
                    ev.status === 'completed'
                      ? 'text-emerald-300'
                      : ev.status === 'thinking'
                      ? 'text-amber-300'
                      : 'text-slate-300'
                  }
                >
                  {ev.message}
                  {typeof ev.latencyMs === 'number' && (
                    <span className="text-slate-500 ml-1.5">({ev.latencyMs}ms)</span>
                  )}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
