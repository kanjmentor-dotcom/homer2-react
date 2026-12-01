import {
  DEFAULT_CONSTRAINTS,
  DEFAULT_FLASHCARD_SETS,
  DEFAULT_PROFILE,
  PRELOADED_ASSIGNMENTS,
} from '../data/presets';
import type {
  Assignment,
  FlashcardSet,
  ScheduleConstraint,
  TelemetryEvent,
  UserProfile,
} from '../types/scholar';
import { scholarAudio } from './audio';

const STORAGE_KEYS = {
  PROFILE: 'scholarflow_react_profile',
  ASSIGNMENTS: 'scholarflow_react_assignments',
  CONSTRAINTS: 'scholarflow_react_constraints',
  TELEMETRY: 'scholarflow_react_telemetry',
  FLASHCARD_SETS: 'scholarflow_react_flashcard_sets',
} as const;

export interface ToggleTaskResult {
  assignments: Assignment[];
  profile: UserProfile;
  xpGained: number;
  assignmentCompleted: boolean;
  leveledUp: boolean;
  taskTitle: string;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn('localStorage write failed:', err);
  }
}

export class StorageService {
  bootstrap(): void {
    if (!localStorage.getItem(STORAGE_KEYS.PROFILE)) {
      writeJson(STORAGE_KEYS.PROFILE, DEFAULT_PROFILE);
    }
    if (!localStorage.getItem(STORAGE_KEYS.CONSTRAINTS)) {
      writeJson(STORAGE_KEYS.CONSTRAINTS, DEFAULT_CONSTRAINTS);
    }
    if (!localStorage.getItem(STORAGE_KEYS.ASSIGNMENTS)) {
      writeJson(STORAGE_KEYS.ASSIGNMENTS, PRELOADED_ASSIGNMENTS);
    }
    if (!localStorage.getItem(STORAGE_KEYS.FLASHCARD_SETS)) {
      writeJson(STORAGE_KEYS.FLASHCARD_SETS, DEFAULT_FLASHCARD_SETS);
    }
    if (!localStorage.getItem(STORAGE_KEYS.TELEMETRY)) {
      const initialTelemetry: TelemetryEvent[] = [
        {
          id: 'tel-boot-1',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          agent: 'orchestrator',
          agentName: 'Swarm Coordinator',
          status: 'completed',
          message:
            'ScholarFlow AI React + TypeScript Swarm booted. 4 preloaded AP/Honors roadmaps & active recall decks ready.',
          latencyMs: 12,
        },
      ];
      writeJson(STORAGE_KEYS.TELEMETRY, initialTelemetry);
    }
  }

  getProfile(): UserProfile {
    const p = readJson<UserProfile>(STORAGE_KEYS.PROFILE, DEFAULT_PROFILE);
    return {
      ...DEFAULT_PROFILE,
      ...p,
      awardedActivityIds: Array.isArray(p.awardedActivityIds) ? p.awardedActivityIds : [],
    };
  }

  updateProfile(partial: Partial<UserProfile>): UserProfile {
    const updated: UserProfile = { ...this.getProfile(), ...partial };
    writeJson(STORAGE_KEYS.PROFILE, updated);
    return updated;
  }

  getAssignments(): Assignment[] {
    return readJson<Assignment[]>(STORAGE_KEYS.ASSIGNMENTS, PRELOADED_ASSIGNMENTS);
  }

  saveAssignments(assignments: Assignment[]): Assignment[] {
    writeJson(STORAGE_KEYS.ASSIGNMENTS, assignments);
    return assignments;
  }

  addAssignment(assignment: Assignment): Assignment[] {
    const next = [assignment, ...this.getAssignments()];
    return this.saveAssignments(next);
  }

  deleteAssignment(assignmentId: string): Assignment[] {
    const next = this.getAssignments().filter((a) => a.id !== assignmentId);
    return this.saveAssignments(next);
  }

  toggleMicroTask(assignmentId: string, subtaskId: string): ToggleTaskResult {
    let xpGained = 0;
    let assignmentCompleted = false;
    let leveledUp = false;
    let taskTitle = '';

    const assignments = this.getAssignments().map((asg) => {
      if (asg.id !== assignmentId) return asg;
      return {
        ...asg,
        subtasks: asg.subtasks.map((s) => ({ ...s })),
      };
    });

    const profile = this.getProfile();
    const awarded = new Set(profile.awardedActivityIds);
    const targetAsg = assignments.find((a) => a.id === assignmentId);

    if (targetAsg) {
      const task = targetAsg.subtasks.find((s) => s.id === subtaskId);
      if (task) {
        task.completed = !task.completed;
        task.completedAt = task.completed ? new Date().toISOString() : null;
        taskTitle = task.title;

        if (task.completed && !awarded.has(task.id)) {
          xpGained += 30;
          awarded.add(task.id);
        }

        const allDone = targetAsg.subtasks.every((s) => s.completed);
        if (allDone && targetAsg.status !== 'completed') {
          targetAsg.status = 'completed';
          assignmentCompleted = true;
          const asgKey = `asg-complete-${targetAsg.id}`;
          if (!awarded.has(asgKey)) {
            xpGained += 100;
            awarded.add(asgKey);
          }
        } else if (!allDone && targetAsg.status === 'completed') {
          targetAsg.status = 'in_progress';
        } else if (!allDone && targetAsg.subtasks.some((s) => s.completed)) {
          targetAsg.status = 'in_progress';
        }
      }
      this.saveAssignments(assignments);
    }

    let newXP = profile.currentXP + xpGained;
    let newLevel = profile.level;
    let targetXP = profile.targetXP;

    while (newXP >= targetXP) {
      newLevel += 1;
      newXP -= targetXP;
      targetXP = Math.round(targetXP * 1.35);
      leveledUp = true;
    }

    if (leveledUp) {
      scholarAudio.playLevelUp();
    } else if (xpGained > 0) {
      scholarAudio.playTaskComplete();
    }

    const updatedProfile = this.updateProfile({
      level: newLevel,
      currentXP: newXP,
      targetXP,
      awardedActivityIds: Array.from(awarded),
    });

    return {
      assignments,
      profile: updatedProfile,
      xpGained,
      assignmentCompleted,
      leveledUp,
      taskTitle,
    };
  }

  updateFlashcardMastery(assignmentId: string, cardId: string, delta: number): Assignment[] {
    const assignments = this.getAssignments().map((asg) => {
      if (asg.id !== assignmentId) return asg;
      return {
        ...asg,
        flashcards: asg.flashcards.map((card) =>
          card.id === cardId
            ? { ...card, masteryLevel: Math.max(0, Math.min(3, (card.masteryLevel || 0) + delta)) }
            : card
        ),
      };
    });
    return this.saveAssignments(assignments);
  }

  getConstraints(): ScheduleConstraint[] {
    return readJson<ScheduleConstraint[]>(STORAGE_KEYS.CONSTRAINTS, DEFAULT_CONSTRAINTS);
  }

  addConstraint(constraint: Omit<ScheduleConstraint, 'id'>): ScheduleConstraint[] {
    const next = [...this.getConstraints(), { ...constraint, id: `ec-${Date.now()}` }];
    writeJson(STORAGE_KEYS.CONSTRAINTS, next);
    return next;
  }

  deleteConstraint(id: string): ScheduleConstraint[] {
    const next = this.getConstraints().filter((c) => c.id !== id);
    writeJson(STORAGE_KEYS.CONSTRAINTS, next);
    return next;
  }

  getFlashcardSets(): FlashcardSet[] {
    const sets = readJson<FlashcardSet[]>(STORAGE_KEYS.FLASHCARD_SETS, DEFAULT_FLASHCARD_SETS);
    return sets.length > 0 ? sets : DEFAULT_FLASHCARD_SETS;
  }

  addFlashcardSet(set: FlashcardSet): FlashcardSet[] {
    const next = [set, ...this.getFlashcardSets()];
    writeJson(STORAGE_KEYS.FLASHCARD_SETS, next);
    return next;
  }

  updateSetCardMastery(setId: string, cardId: string, delta: number): FlashcardSet[] {
    const next = this.getFlashcardSets().map((set) => {
      if (set.id !== setId) return set;
      return {
        ...set,
        cards: set.cards.map((c) =>
          c.id === cardId
            ? { ...c, masteryLevel: Math.max(0, Math.min(3, (c.masteryLevel || 0) + delta)) }
            : c
        ),
      };
    });
    writeJson(STORAGE_KEYS.FLASHCARD_SETS, next);
    return next;
  }

  deleteFlashcardSet(setId: string): FlashcardSet[] {
    const next = this.getFlashcardSets().filter((s) => s.id !== setId);
    writeJson(STORAGE_KEYS.FLASHCARD_SETS, next);
    return next;
  }

  getTelemetry(): TelemetryEvent[] {
    return readJson<TelemetryEvent[]>(STORAGE_KEYS.TELEMETRY, []);
  }

  addTelemetry(event: Omit<TelemetryEvent, 'id' | 'timestamp'>): TelemetryEvent[] {
    const entry: TelemetryEvent = {
      ...event,
      id: `tel-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    };
    const next = [entry, ...this.getTelemetry()].slice(0, 100);
    writeJson(STORAGE_KEYS.TELEMETRY, next);
    return next;
  }

  clearTelemetry(): TelemetryEvent[] {
    writeJson(STORAGE_KEYS.TELEMETRY, []);
    return [];
  }

  resetDemo(): void {
    writeJson(STORAGE_KEYS.PROFILE, DEFAULT_PROFILE);
    writeJson(STORAGE_KEYS.CONSTRAINTS, DEFAULT_CONSTRAINTS);
    writeJson(STORAGE_KEYS.ASSIGNMENTS, PRELOADED_ASSIGNMENTS);
    writeJson(STORAGE_KEYS.FLASHCARD_SETS, DEFAULT_FLASHCARD_SETS);
    writeJson(STORAGE_KEYS.TELEMETRY, []);
  }
}

export const storageService = new StorageService();
