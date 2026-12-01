import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { scholarAudio } from '../services/audio';
import { swarmOrchestrator, type RawAssignmentInput } from '../services/agents';
import { storageService } from '../services/storage';
import type {
  AgentId,
  AgentNodeStatus,
  Assignment,
  FlashcardSet,
  PomodoroMode,
  ScheduleConstraint,
  SubjectKey,
  TelemetryEvent,
  UserProfile,
  ViewRoute,
} from '../types/scholar';

export interface ToastNotice {
  id: string;
  message: string;
  tone: 'indigo' | 'emerald' | 'amber';
}

interface ScholarContextValue {
  // Routing
  activeView: ViewRoute;
  navigate: (view: ViewRoute) => void;
  mobileSidebarOpen: boolean;
  setMobileSidebarOpen: (open: boolean) => void;

  // Core Data
  profile: UserProfile;
  assignments: Assignment[];
  constraints: ScheduleConstraint[];
  flashcardSets: FlashcardSet[];
  telemetry: TelemetryEvent[];
  selectedAssignmentId: string;
  setSelectedAssignmentId: (id: string) => void;

  // Swarm Execution State
  agentNodes: Record<AgentId, AgentNodeStatus>;
  isSwarmRunning: boolean;
  runSwarmIngestion: (input: RawAssignmentInput) => Promise<Assignment>;

  // Actions
  updateProfile: (partial: Partial<UserProfile>) => void;
  toggleMicroTask: (assignmentId: string, subtaskId: string) => void;
  deleteAssignment: (assignmentId: string) => void;
  addConstraint: (constraint: Omit<ScheduleConstraint, 'id'>) => void;
  deleteConstraint: (id: string) => void;
  updateAssignmentCardMastery: (assignmentId: string, cardId: string, delta: number) => void;
  generateTopicDeck: (params: {
    subject: SubjectKey;
    topic: string;
    details: string;
    count: number;
    difficulty: 'Foundational' | 'Intermediate' | 'AP / Honors';
  }) => Promise<FlashcardSet>;
  updateSetCardMastery: (setId: string, cardId: string, delta: number) => void;
  deleteFlashcardSet: (setId: string) => void;
  clearTelemetry: () => void;
  resetDemoData: () => void;

  // Pomodoro & Focus Audio (persists across tabs)
  pomodoroMode: PomodoroMode;
  pomodoroTimeLeft: number;
  isPomodoroRunning: boolean;
  focusedTaskLabel: string;
  setFocusedTaskLabel: (label: string) => void;
  setPomodoroMode: (mode: PomodoroMode) => void;
  togglePomodoroRunning: () => void;
  resetPomodoro: () => void;
  isPinkNoisePlaying: boolean;
  pinkNoiseVolume: number;
  togglePinkNoise: () => void;
  setPinkNoiseVolume: (vol: number) => void;

  // Modals
  settingsModalOpen: boolean;
  focusProfileNameOnOpen: boolean;
  openSettingsModal: (focusName?: boolean) => void;
  closeSettingsModal: () => void;
  bedtimeModalOpen: boolean;
  setBedtimeModalOpen: (open: boolean) => void;
  commitmentModalOpen: boolean;
  setCommitmentModalOpen: (open: boolean) => void;

  // Notifications
  toast: ToastNotice | null;
  showToast: (message: string, tone?: ToastNotice['tone']) => void;
}

const VALID_VIEWS: ViewRoute[] = [
  'dashboard',
  'assignments',
  'planner',
  'flashcards',
  'quizzes',
  'unstuck',
  'progress',
  'swarm',
];

function parseHashRoute(): ViewRoute {
  const raw = window.location.hash.replace(/^#/, '').toLowerCase().trim();
  if (raw === 'standup') return 'progress';
  if (raw === 'studyhall') return 'flashcards';
  if (VALID_VIEWS.includes(raw as ViewRoute)) return raw as ViewRoute;
  return 'dashboard';
}

const ScholarContext = createContext<ScholarContextValue | null>(null);

export const ScholarProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  storageService.bootstrap();

  const [activeView, setActiveView] = useState<ViewRoute>(() => parseHashRoute());
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [profile, setProfile] = useState<UserProfile>(() => storageService.getProfile());
  const [assignments, setAssignments] = useState<Assignment[]>(() => storageService.getAssignments());
  const [constraints, setConstraints] = useState<ScheduleConstraint[]>(() => storageService.getConstraints());
  const [flashcardSets, setFlashcardSets] = useState<FlashcardSet[]>(() => storageService.getFlashcardSets());
  const [telemetry, setTelemetry] = useState<TelemetryEvent[]>(() => storageService.getTelemetry());
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string>(
    () => storageService.getAssignments()[0]?.id ?? ''
  );

  const [agentNodes, setAgentNodes] = useState<Record<AgentId, AgentNodeStatus>>({
    architect: 'idle',
    strategist: 'idle',
    concept_coach: 'idle',
    standup_coach: 'idle',
  });
  const [isSwarmRunning, setIsSwarmRunning] = useState(false);

  // Modals
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [focusProfileNameOnOpen, setFocusProfileNameOnOpen] = useState(false);
  const [bedtimeModalOpen, setBedtimeModalOpen] = useState(false);
  const [commitmentModalOpen, setCommitmentModalOpen] = useState(false);

  // Toast
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, tone: ToastNotice['tone'] = 'indigo') => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ id: String(Date.now()), message, tone });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3600);
  }, []);

  // Pomodoro & Audio
  const [pomodoroMode, setPomodoroModeState] = useState<PomodoroMode>('focus');
  const [pomodoroTimeLeft, setPomodoroTimeLeft] = useState<number>(25 * 60);
  const [isPomodoroRunning, setIsPomodoroRunning] = useState<boolean>(false);
  const [focusedTaskLabel, setFocusedTaskLabel] = useState<string>('General Deep Focus Sprint');
  const [isPinkNoisePlaying, setIsPinkNoisePlaying] = useState<boolean>(false);
  const [pinkNoiseVolume, setPinkNoiseVolumeState] = useState<number>(0.25);

  const navigate = useCallback((view: ViewRoute) => {
    setActiveView(view);
    setMobileSidebarOpen(false);
    if (window.location.hash !== `#${view}`) {
      try {
        window.history.replaceState(null, '', `#${view}`);
      } catch {
        window.location.hash = view;
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setActiveView(parseHashRoute());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Pomodoro tick effect
  useEffect(() => {
    if (!isPomodoroRunning) return;
    const id = window.setInterval(() => {
      setPomodoroTimeLeft((prev) => {
        if (prev <= 1) {
          setIsPomodoroRunning(false);
          if (pomodoroMode === 'focus') {
            scholarAudio.playBell();
            showToast('25-minute Focus Sprint complete! Time for a 5-minute break.', 'emerald');
            setPomodoroModeState('break');
            return 5 * 60;
          } else {
            scholarAudio.playBreakBell();
            showToast('Break complete! Ready for your next sprint.', 'indigo');
            setPomodoroModeState('focus');
            return 25 * 60;
          }
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPomodoroRunning, pomodoroMode, showToast]);

  const setPomodoroMode = useCallback((mode: PomodoroMode) => {
    setIsPomodoroRunning(false);
    setPomodoroModeState(mode);
    setPomodoroTimeLeft(mode === 'focus' ? 25 * 60 : 5 * 60);
  }, []);

  const togglePomodoroRunning = useCallback(() => {
    setIsPomodoroRunning((running) => {
      if (!running) {
        if (pomodoroMode === 'focus') scholarAudio.playBell(528, 1.2);
        else scholarAudio.playBreakBell();
      }
      return !running;
    });
  }, [pomodoroMode]);

  const resetPomodoro = useCallback(() => {
    setIsPomodoroRunning(false);
    setPomodoroTimeLeft(pomodoroMode === 'focus' ? 25 * 60 : 5 * 60);
  }, [pomodoroMode]);

  const togglePinkNoise = useCallback(() => {
    if (isPinkNoisePlaying) {
      scholarAudio.stopPinkNoise();
      setIsPinkNoisePlaying(false);
    } else {
      scholarAudio.startPinkNoise(pinkNoiseVolume);
      setIsPinkNoisePlaying(true);
    }
  }, [isPinkNoisePlaying, pinkNoiseVolume]);

  const setPinkNoiseVolume = useCallback((vol: number) => {
    setPinkNoiseVolumeState(vol);
    scholarAudio.setPinkNoiseVolume(vol);
  }, []);

  // Core CRUD & Agent Actions
  const updateProfile = useCallback(
    (partial: Partial<UserProfile>) => {
      const updated = storageService.updateProfile(partial);
      setProfile(updated);
      showToast('Profile & settings saved.', 'emerald');
    },
    [showToast]
  );

  const toggleMicroTask = useCallback(
    (assignmentId: string, subtaskId: string) => {
      const res = storageService.toggleMicroTask(assignmentId, subtaskId);
      setAssignments(res.assignments);
      setProfile(res.profile);
      if (res.leveledUp) {
        showToast(`Level Up! You reached Level ${res.profile.level} Scholar (+${res.xpGained} XP)`, 'emerald');
      } else if (res.assignmentCompleted) {
        showToast(`Assignment complete! +${res.xpGained} XP awarded.`, 'emerald');
      } else if (res.xpGained > 0) {
        showToast(`+${res.xpGained} XP earned for completing "${res.taskTitle}"`, 'indigo');
      }
    },
    [showToast]
  );

  const deleteAssignment = useCallback(
    (assignmentId: string) => {
      const next = storageService.deleteAssignment(assignmentId);
      setAssignments(next);
      if (selectedAssignmentId === assignmentId) {
        setSelectedAssignmentId(next[0]?.id ?? '');
      }
      showToast('Assignment removed.', 'amber');
    },
    [selectedAssignmentId, showToast]
  );

  const addConstraint = useCallback(
    (constraint: Omit<ScheduleConstraint, 'id'>) => {
      const next = storageService.addConstraint(constraint);
      setConstraints(next);
      showToast(`Added "${constraint.name}" to your weekly routine.`, 'emerald');
    },
    [showToast]
  );

  const deleteConstraint = useCallback(
    (id: string) => {
      const next = storageService.deleteConstraint(id);
      setConstraints(next);
      showToast('Commitment removed from schedule.', 'amber');
    },
    [showToast]
  );

  const updateAssignmentCardMastery = useCallback((assignmentId: string, cardId: string, delta: number) => {
    setAssignments(storageService.updateFlashcardMastery(assignmentId, cardId, delta));
  }, []);

  const generateTopicDeck = useCallback(
    async (params: {
      subject: SubjectKey;
      topic: string;
      details: string;
      count: number;
      difficulty: 'Foundational' | 'Intermediate' | 'AP / Honors';
    }) => {
      const deck = await swarmOrchestrator.generateTopicFlashcards(params, profile.geminiApiKey);
      const next = storageService.addFlashcardSet(deck);
      setFlashcardSets(next);
      setTelemetry(
        storageService.addTelemetry({
          agent: 'concept_coach',
          agentName: 'Socratic Concept Coach',
          status: 'completed',
          message: `Synthesized ${deck.cards.length}-card active recall deck on "${deck.title}".`,
        })
      );
      showToast(`Created "${deck.title}" flashcard deck (${deck.cards.length} cards).`, 'emerald');
      return deck;
    },
    [profile.geminiApiKey, showToast]
  );

  const updateSetCardMastery = useCallback((setId: string, cardId: string, delta: number) => {
    setFlashcardSets(storageService.updateSetCardMastery(setId, cardId, delta));
  }, []);

  const deleteFlashcardSet = useCallback(
    (setId: string) => {
      setFlashcardSets(storageService.deleteFlashcardSet(setId));
      showToast('Flashcard deck removed.', 'amber');
    },
    [showToast]
  );

  const runSwarmIngestion = useCallback(
    async (input: RawAssignmentInput) => {
      setIsSwarmRunning(true);
      try {
        const created = await swarmOrchestrator.processAssignment(input, profile, constraints, {
          onNodeStatus: (agent, status) => {
            setAgentNodes((prev) => ({ ...prev, [agent]: status }));
          },
          onTelemetry: (event) => {
            setTelemetry(storageService.addTelemetry(event));
          },
        });
        const next = storageService.addAssignment(created);
        setAssignments(next);
        setSelectedAssignmentId(created.id);
        scholarAudio.playTaskComplete();
        showToast(
          `Swarm planned "${created.title}" into ${created.subtasks.length} micro-tasks!`,
          'emerald'
        );
        return created;
      } finally {
        setIsSwarmRunning(false);
      }
    },
    [constraints, profile, showToast]
  );

  const clearTelemetry = useCallback(() => {
    setTelemetry(storageService.clearTelemetry());
  }, []);

  const resetDemoData = useCallback(() => {
    storageService.resetDemo();
    storageService.bootstrap();
    setProfile(storageService.getProfile());
    const freshAsgs = storageService.getAssignments();
    setAssignments(freshAsgs);
    setSelectedAssignmentId(freshAsgs[0]?.id ?? '');
    setConstraints(storageService.getConstraints());
    setFlashcardSets(storageService.getFlashcardSets());
    setTelemetry(storageService.getTelemetry());
    showToast('Demo data restored to defaults.', 'indigo');
  }, [showToast]);

  const openSettingsModal = useCallback((focusName = false) => {
    setFocusProfileNameOnOpen(focusName);
    setSettingsModalOpen(true);
  }, []);

  const closeSettingsModal = useCallback(() => {
    setSettingsModalOpen(false);
  }, []);

  return (
    <ScholarContext.Provider
      value={{
        activeView,
        navigate,
        mobileSidebarOpen,
        setMobileSidebarOpen,
        profile,
        assignments,
        constraints,
        flashcardSets,
        telemetry,
        selectedAssignmentId,
        setSelectedAssignmentId,
        agentNodes,
        isSwarmRunning,
        runSwarmIngestion,
        updateProfile,
        toggleMicroTask,
        deleteAssignment,
        addConstraint,
        deleteConstraint,
        updateAssignmentCardMastery,
        generateTopicDeck,
        updateSetCardMastery,
        deleteFlashcardSet,
        clearTelemetry,
        resetDemoData,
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
        settingsModalOpen,
        focusProfileNameOnOpen,
        openSettingsModal,
        closeSettingsModal,
        bedtimeModalOpen,
        setBedtimeModalOpen,
        commitmentModalOpen,
        setCommitmentModalOpen,
        toast,
        showToast,
      }}
    >
      {children}
    </ScholarContext.Provider>
  );
};

export function useScholar(): ScholarContextValue {
  const ctx = useContext(ScholarContext);
  if (!ctx) throw new Error('useScholar must be used inside ScholarProvider');
  return ctx;
}
