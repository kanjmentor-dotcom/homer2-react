export type SubjectKey = 'apush' | 'bio' | 'math' | 'lit' | 'chem' | 'general' | 'history';

export type CognitiveLoad = 'High' | 'Medium' | 'Low';

export type AssignmentStatus = 'scheduled' | 'in_progress' | 'completed';

export type ConstraintCategory = 'Athletics' | 'Club' | 'Routine' | 'Work';

export type AgentId = 'architect' | 'strategist' | 'concept_coach' | 'standup_coach';

export type AgentNodeStatus = 'idle' | 'thinking' | 'completed' | 'error';

export type ViewRoute =
  | 'dashboard'
  | 'assignments'
  | 'planner'
  | 'flashcards'
  | 'quizzes'
  | 'unstuck'
  | 'progress'
  | 'swarm';

export type StudyHallTab = 'flashcards' | 'quizzes' | 'unstuck';

export type PomodoroMode = 'focus' | 'break';

export interface UserProfile {
  name: string;
  grade: string;
  level: number;
  currentXP: number;
  targetXP: number;
  streakDays: number;
  lastActiveDate: string;
  targetBedtime: string;
  studyStartTime: string;
  geminiApiKey: string;
  awardedActivityIds: string[];
}

export interface Subtask {
  id: string;
  assignmentId: string;
  sequenceOrder: number;
  title: string;
  description: string;
  durationMinutes: number;
  cognitiveLoad: CognitiveLoad;
  scheduledDate: string;
  scheduledSlot: string;
  completed: boolean;
  completedAt?: string | null;
}

export interface Pitfall {
  trap: string;
  mitigation: string;
  warningContext: string;
}

export interface Flashcard {
  id: string;
  retrievalPrompt: string;
  mechanisticExplanation: string;
  masteryLevel: number;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  feedbackMap: Record<number, string>;
}

export interface Assignment {
  id: string;
  title: string;
  subject: SubjectKey;
  rawPrompt: string;
  dueDate: string;
  totalEstimatedMinutes: number;
  status: AssignmentStatus;
  createdAt: string;
  subtasks: Subtask[];
  pitfalls: Pitfall[];
  flashcards: Flashcard[];
  quizzes: QuizQuestion[];
  bedtimeAlerts?: string[];
  engineUsed?: string;
}

export interface FlashcardSet {
  id: string;
  title: string;
  subject: SubjectKey;
  topic: string;
  details: string;
  difficulty: 'Foundational' | 'Intermediate' | 'AP / Honors';
  cardCount: number;
  createdAt: string;
  engineType: string;
  cards: Flashcard[];
}

export interface ScheduleConstraint {
  id: string;
  dayOfWeek: number; // 0 = Sun ... 6 = Sat
  name: string;
  startTime: string;
  endTime: string;
  category: ConstraintCategory;
}

export interface TelemetryEvent {
  id: string;
  timestamp: string;
  agent: AgentId | 'orchestrator';
  agentName: string;
  status: AgentNodeStatus;
  message: string;
  latencyMs?: number;
}

export interface SocraticMessage {
  id: string;
  role: 'student' | 'coach';
  content: string;
  guardrailTriggered?: boolean;
  timestamp: string;
}

export interface DemoPreset {
  key: 'apush' | 'bio' | 'math' | 'lit';
  emoji: string;
  label: string;
  shortDesc: string;
  title: string;
  subject: SubjectKey;
  daysOffset: number;
  prompt: string;
  accentClasses: string;
}
