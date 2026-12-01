import type {
  AgentId,
  AgentNodeStatus,
  Assignment,
  CognitiveLoad,
  Flashcard,
  FlashcardSet,
  Pitfall,
  QuizQuestion,
  ScheduleConstraint,
  SubjectKey,
  Subtask,
  TelemetryEvent,
  UserProfile,
} from '../types/scholar';

export interface SwarmProgressCallback {
  onNodeStatus: (agent: AgentId, status: AgentNodeStatus) => void;
  onTelemetry: (event: Omit<TelemetryEvent, 'id' | 'timestamp'>) => void;
}

export interface RawAssignmentInput {
  title: string;
  subject: SubjectKey;
  dueDate: string;
  rawPrompt: string;
}

interface ArchitectOutput {
  subtasks: Omit<Subtask, 'assignmentId' | 'scheduledDate' | 'scheduledSlot'>[];
  pitfalls: Pitfall[];
  engineUsed: string;
}

interface CoachOutput {
  flashcards: Flashcard[];
  quizzes: QuizQuestion[];
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const formatSlotTime = (totalMins: number): string => {
  const h = Math.floor(totalMins / 60) % 24;
  const m = totalMins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

async function callGeminiJson<T>(apiKey: string, prompt: string): Promise<T> {
  const resp = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
      apiKey
    )}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.25,
          responseMimeType: 'application/json',
        },
      }),
    }
  );
  if (!resp.ok) {
    throw new Error(`Gemini API HTTP ${resp.status}`);
  }
  const data = (await resp.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Empty Gemini response');
  return JSON.parse(text) as T;
}

export class ScholarSwarmOrchestrator {
  async processAssignment(
    rawInput: RawAssignmentInput,
    profile: UserProfile,
    constraints: ScheduleConstraint[],
    callbacks: SwarmProgressCallback
  ): Promise<Assignment> {
    const assignmentId = `asg-${Date.now()}`;
    const apiKey = profile.geminiApiKey.trim();

    // Reset nodes
    (['architect', 'strategist', 'concept_coach', 'standup_coach'] as AgentId[]).forEach((id) =>
      callbacks.onNodeStatus(id, 'idle')
    );

    // ------------------------------------------------------------------
    // AGENT 1: TASK ARCHITECT (Cognitive Deconstruction)
    // ------------------------------------------------------------------
    const t1 = performance.now();
    callbacks.onNodeStatus('architect', 'thinking');
    callbacks.onTelemetry({
      agent: 'architect',
      agentName: 'Task Architect',
      status: 'thinking',
      message: `Analyzing "${rawInput.title}" (${rawInput.subject.toUpperCase()}) for deliverables, cognitive load, and academic traps.`,
    });

    const archResult = await this.runTaskArchitect(rawInput, apiKey);
    const l1 = Math.round(performance.now() - t1);

    callbacks.onNodeStatus('architect', 'completed');
    callbacks.onTelemetry({
      agent: 'architect',
      agentName: 'Task Architect',
      status: 'completed',
      message: `Decomposed into ${archResult.subtasks.length} atomic micro-tasks with ${archResult.pitfalls.length} pitfall guards (${archResult.engineUsed}).`,
      latencyMs: l1,
    });

    // ------------------------------------------------------------------
    // AGENT 2: TEMPORAL STRATEGIST (Extracurricular & Bedtime Defense)
    // ------------------------------------------------------------------
    const t2 = performance.now();
    callbacks.onNodeStatus('strategist', 'thinking');
    callbacks.onTelemetry({
      agent: 'strategist',
      agentName: 'Temporal Strategist',
      status: 'thinking',
      message: `Checking ${constraints.length} recurring commitments and enforcing ${profile.targetBedtime} hard-stop bedtime.`,
    });

    await delay(420);
    const { scheduledSubtasks, alerts, daysUsed } = this.runTemporalStrategist(
      assignmentId,
      archResult.subtasks,
      rawInput.dueDate,
      profile,
      constraints
    );
    const l2 = Math.round(performance.now() - t2);

    callbacks.onNodeStatus('strategist', 'completed');
    callbacks.onTelemetry({
      agent: 'strategist',
      agentName: 'Temporal Strategist',
      status: 'completed',
      message: `Distributed workload across ${daysUsed} study evening(s). ${
        alerts.length > 0 ? alerts[0] : `Bedtime (${profile.targetBedtime}) strictly defended.`
      }`,
      latencyMs: l2,
    });

    // ------------------------------------------------------------------
    // AGENT 3: SOCRATIC CONCEPT COACH (Flashcards & Quizzes)
    // ------------------------------------------------------------------
    const t3 = performance.now();
    callbacks.onNodeStatus('concept_coach', 'thinking');
    callbacks.onTelemetry({
      agent: 'concept_coach',
      agentName: 'Socratic Concept Coach',
      status: 'thinking',
      message: `Synthesizing active recall flashcards and diagnostic mastery quiz for "${rawInput.title}".`,
    });

    const coachResult = await this.runConceptCoach(rawInput, apiKey);
    const l3 = Math.round(performance.now() - t3);

    callbacks.onNodeStatus('concept_coach', 'completed');
    callbacks.onTelemetry({
      agent: 'concept_coach',
      agentName: 'Socratic Concept Coach',
      status: 'completed',
      message: `Generated ${coachResult.flashcards.length} 3D active-recall cards and ${coachResult.quizzes.length} mastery quiz item(s).`,
      latencyMs: l3,
    });

    // ------------------------------------------------------------------
    // AGENT 4: STANDUP COACH (Focus Queue Sync)
    // ------------------------------------------------------------------
    const t4 = performance.now();
    callbacks.onNodeStatus('standup_coach', 'thinking');
    await delay(300);
    const totalMinutes = scheduledSubtasks.reduce((sum, s) => sum + s.durationMinutes, 0);
    const l4 = Math.round(performance.now() - t4);

    callbacks.onNodeStatus('standup_coach', 'completed');
    callbacks.onTelemetry({
      agent: 'standup_coach',
      agentName: 'Standup Coach',
      status: 'completed',
      message: `Synced ${scheduledSubtasks.length} steps (${totalMinutes} mins total) to Today's Priority Focus Queue and Pomodoro Studio.`,
      latencyMs: l4,
    });

    return {
      id: assignmentId,
      title: rawInput.title.trim(),
      subject: rawInput.subject,
      rawPrompt: rawInput.rawPrompt.trim(),
      dueDate: rawInput.dueDate,
      totalEstimatedMinutes: totalMinutes,
      status: 'scheduled',
      createdAt: new Date().toISOString(),
      subtasks: scheduledSubtasks,
      pitfalls: archResult.pitfalls,
      flashcards: coachResult.flashcards,
      quizzes: coachResult.quizzes,
      bedtimeAlerts: alerts,
      engineUsed: archResult.engineUsed,
    };
  }

  private async runTaskArchitect(rawInput: RawAssignmentInput, apiKey: string): Promise<ArchitectOutput> {
    if (apiKey) {
      try {
        const prompt = `You are Task Architect, an academic executive-function AI for high school AP/Honors students.
Deconstruct this assignment into 4 atomic 15-35 minute micro-tasks and 2 pedagogical pitfalls.
Return strict JSON:
{
  "subtasks": [{"title": string, "description": string, "durationMinutes": number, "cognitiveLoad": "High"|"Medium"|"Low"}],
  "pitfalls": [{"trap": string, "mitigation": string, "warningContext": string}]
}
Title: ${rawInput.title}
Subject: ${rawInput.subject}
Instructions: ${rawInput.rawPrompt}`;

        const json = await callGeminiJson<{
          subtasks?: Array<{
            title: string;
            description: string;
            durationMinutes: number;
            cognitiveLoad: CognitiveLoad;
          }>;
          pitfalls?: Pitfall[];
        }>(apiKey, prompt);

        if (json.subtasks && json.subtasks.length >= 2) {
          return {
            subtasks: json.subtasks.map((s, idx) => ({
              id: `sub-${Date.now()}-${idx + 1}`,
              sequenceOrder: idx + 1,
              title: s.title,
              description: s.description,
              durationMinutes: Math.max(15, Math.min(40, Number(s.durationMinutes) || 25)),
              cognitiveLoad: (['High', 'Medium', 'Low'].includes(s.cognitiveLoad)
                ? s.cognitiveLoad
                : 'Medium') as CognitiveLoad,
              completed: false,
            })),
            pitfalls: json.pitfalls?.length
              ? json.pitfalls
              : [
                  {
                    trap: 'Jumping straight into drafting without verifying rubric deliverables',
                    mitigation: 'Check each rubric criterion before starting step 2.',
                    warningContext: 'Missing a required section causes avoidable point deductions.',
                  },
                ],
            engineUsed: 'Gemini 2.5 Flash Live API',
          };
        }
      } catch (err) {
        console.warn('Gemini Task Architect fallback to Local Heuristic:', err);
      }
    }

    await delay(480);
    return this.heuristicArchitect(rawInput);
  }

  private heuristicArchitect(rawInput: RawAssignmentInput): ArchitectOutput {
    const text = `${rawInput.title} ${rawInput.rawPrompt}`.toLowerCase();
    const subject = rawInput.subject;
    const ts = Date.now();

    if (subject === 'bio' || text.includes('lab') || text.includes('ferment') || text.includes('enzyme')) {
      return {
        engineUsed: 'Local Heuristic Knowledge Base',
        subtasks: [
          {
            id: `sub-${ts}-1`,
            sequenceOrder: 1,
            title: 'Quantitative Data Table & Error-Bar Graph',
            description:
              'Organize raw experimental measurements, compute mean/standard error, and plot properly labeled axes with units.',
            durationMinutes: 25,
            cognitiveLoad: 'High',
            completed: false,
          },
          {
            id: `sub-${ts}-2`,
            sequenceOrder: 2,
            title: 'Results Trend Analysis & Control Comparison',
            description:
              'Compare experimental conditions quantitatively against the control group without yet speculating on mechanism.',
            durationMinutes: 25,
            cognitiveLoad: 'Medium',
            completed: false,
          },
          {
            id: `sub-${ts}-3`,
            sequenceOrder: 3,
            title: 'Mechanistic Discussion & Error Analysis',
            description:
              'Connect observed biological rates to cellular mechanisms (enzyme kinetics/ATP yield) and explain experimental sources of error.',
            durationMinutes: 35,
            cognitiveLoad: 'High',
            completed: false,
          },
          {
            id: `sub-${ts}-4`,
            sequenceOrder: 4,
            title: 'Peer-Reviewed Citations & Rubric Proofread',
            description: 'Format APA references, verify figure captions, and double-check all teacher rubric items.',
            durationMinutes: 20,
            cognitiveLoad: 'Low',
            completed: false,
          },
        ],
        pitfalls: [
          {
            trap: 'Claiming the hypothesis was "proven" or omitting error bars on graphs',
            mitigation: 'State whether data "supported" or "refuted" the hypothesis and include +/- SE error bars.',
            warningContext: 'AP Bio rubrics penalize absolute proof language and unquantified graph variance.',
          },
          {
            trap: 'Mixing Results observations with Discussion interpretation',
            mitigation: 'Keep Results strictly objective; reserve biochemical mechanism explanations for Discussion.',
            warningContext: 'Separating observation from interpretation is core scientific writing structure.',
          },
        ],
      };
    }

    if (subject === 'apush' || subject === 'history' || text.includes('dbq')) {
      return {
        engineUsed: 'Local Heuristic Knowledge Base',
        subtasks: [
          {
            id: `sub-${ts}-1`,
            sequenceOrder: 1,
            title: 'HIPP Document Annotation & Thematic Grouping',
            description:
              'Annotate Historical Situation, Intended Audience, Purpose, and Point of View for every source and sort into 2-3 argument clusters.',
            durationMinutes: 25,
            cognitiveLoad: 'High',
            completed: false,
          },
          {
            id: `sub-${ts}-2`,
            sequenceOrder: 2,
            title: 'Contextualization & Defensible Thesis Statement',
            description:
              'Draft 3-4 sentences of broader historical context followed by an "Although X, Y because Z" line-of-reasoning thesis.',
            durationMinutes: 25,
            cognitiveLoad: 'High',
            completed: false,
          },
          {
            id: `sub-${ts}-3`,
            sequenceOrder: 3,
            title: 'Body Paragraphs with Explicit Outside Evidence',
            description:
              'Synthesize document clusters with at least two named historical events not found in the provided sources.',
            durationMinutes: 30,
            cognitiveLoad: 'Medium',
            completed: false,
          },
          {
            id: `sub-${ts}-4`,
            sequenceOrder: 4,
            title: 'Complexity Check & Rubric Audit',
            description: 'Verify counter-perspective nuance and cross-check every AP DBQ rubric point.',
            durationMinutes: 20,
            cognitiveLoad: 'Low',
            completed: false,
          },
        ],
        pitfalls: [
          {
            trap: 'Summarizing documents instead of analyzing author perspective (HIPP)',
            mitigation: 'Explain WHY the author\'s audience or historical context shapes their claim.',
            warningContext: 'Document summaries do not earn AP sourcing credit.',
          },
          {
            trap: 'Vague outside evidence without specific historical naming',
            mitigation: 'Name specific statutes, movements, or events not mentioned in the prompt.',
            warningContext: 'General references earn 0 outside-evidence points.',
          },
        ],
      };
    }

    if (subject === 'math' || text.includes('calc') || text.includes('deriv') || text.includes('proof')) {
      return {
        engineUsed: 'Local Heuristic Knowledge Base',
        subtasks: [
          {
            id: `sub-${ts}-1`,
            sequenceOrder: 1,
            title: 'Formula Recall & Constraint Modeling Setup',
            description: 'Identify knowns, unknowns, primary equations, and geometric/algebraic constraints.',
            durationMinutes: 20,
            cognitiveLoad: 'Medium',
            completed: false,
          },
          {
            id: `sub-${ts}-2`,
            sequenceOrder: 2,
            title: 'Core Analytical Derivation & Critical Points',
            description: 'Execute step-by-step differentiation, identity manipulation, or implicit rate solving.',
            durationMinutes: 30,
            cognitiveLoad: 'High',
            completed: false,
          },
          {
            id: `sub-${ts}-3`,
            sequenceOrder: 3,
            title: 'Formal Justification & Unit Verification',
            description: 'Write explicit theorem justifications (First Derivative Test / EVT) and verify final signs & units.',
            durationMinutes: 25,
            cognitiveLoad: 'High',
            completed: false,
          },
          {
            id: `sub-${ts}-4`,
            sequenceOrder: 4,
            title: 'Edge-Case Sanity Check & Clean Write-Up',
            description: 'Check boundary values and format final solutions clearly for partial-credit readability.',
            durationMinutes: 15,
            cognitiveLoad: 'Low',
            completed: false,
          },
        ],
        pitfalls: [
          {
            trap: 'Skipping formal justification statements for maxima/minima or proofs',
            mitigation: 'Always explicitly state sign changes and theorem names in complete sentences.',
            warningContext: 'AP graders require explicit justification, not just a numeric answer.',
          },
          {
            trap: 'Dropping units or substituting dynamic values before differentiating',
            mitigation: 'Differentiate symbolically first; plug in instantaneous values only at the final step.',
            warningContext: 'Early substitution collapses changing variables into zero derivatives.',
          },
        ],
      };
    }

    return {
      engineUsed: 'Local Heuristic Knowledge Base',
      subtasks: [
        {
          id: `sub-${ts}-1`,
          sequenceOrder: 1,
          title: 'Prompt Breakdown & Evidence Gathering',
          description: `Extract every rubric requirement for "${rawInput.title}" and collect 3-4 specific citations or worked examples.`,
          durationMinutes: 20,
          cognitiveLoad: 'Medium',
          completed: false,
        },
        {
          id: `sub-${ts}-2`,
          sequenceOrder: 2,
          title: 'Core Thesis / Problem Architecture',
          description: 'Draft your central analytical claim or outline the primary solution structure before writing prose.',
          durationMinutes: 25,
          cognitiveLoad: 'High',
          completed: false,
        },
        {
          id: `sub-${ts}-3`,
          sequenceOrder: 3,
          title: 'Deep Execution Sprint (Core Deliverable)',
          description: 'Complete the main analytical paragraphs or multi-step exercises in an undistracted Pomodoro block.',
          durationMinutes: 35,
          cognitiveLoad: 'High',
          completed: false,
        },
        {
          id: `sub-${ts}-4`,
          sequenceOrder: 4,
          title: 'Self-Critique, Formatting & Submission Check',
          description: 'Review clarity, citations, and formatting against teacher guidelines before submitting.',
          durationMinutes: 15,
          cognitiveLoad: 'Low',
          completed: false,
        },
      ],
      pitfalls: [
        {
          trap: 'Attempting the entire assignment in one unstructured late-night sitting',
          mitigation: 'Follow the scheduled 20-35 minute sprints across separate evenings.',
          warningContext: 'Executive function fatigue causes mental block when work is tackled all at once.',
        },
        {
          trap: 'Passive rereading instead of active writing or problem solving',
          mitigation: 'Draft messy bullet claims and test recall before checking notes.',
          warningContext: 'Passive review creates an illusion of mastery without exam retention.',
        },
      ],
    };
  }

  private runTemporalStrategist(
    assignmentId: string,
    subtasks: Omit<Subtask, 'assignmentId' | 'scheduledDate' | 'scheduledSlot'>[],
    dueDateStr: string,
    profile: UserProfile,
    constraints: ScheduleConstraint[]
  ): { scheduledSubtasks: Subtask[]; alerts: string[]; daysUsed: number } {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const dueDate = new Date(`${dueDateStr}T00:00:00`);
    const daysUntilDue = Math.max(
      1,
      Math.round((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
    );

    const [bedH, bedM] = (profile.targetBedtime || '22:30').split(':').map(Number);
    const bedtimeMinutes = bedH * 60 + bedM;

    const [studyH, studyM] = (profile.studyStartTime || '16:00').split(':').map(Number);
    const baseStudyStart = studyH * 60 + studyM;

    const tasksPerDay = Math.max(1, Math.ceil(subtasks.length / daysUntilDue));
    const scheduledSubtasks: Subtask[] = [];
    const alerts: string[] = [];
    const usedDates = new Set<string>();

    let currentDayOffset = 0;
    let dayTaskCounter = 0;
    let dayAllocatedMinutes = 0;

    for (let i = 0; i < subtasks.length; i++) {
      const task = subtasks[i];
      const targetDate = new Date(today.getTime() + currentDayOffset * 86400000);
      const dayOfWeek = targetDate.getDay();
      const dateStr = targetDate.toISOString().split('T')[0];

      const dayConflicts = constraints.filter((c) => c.dayOfWeek === dayOfWeek);
      let startMinutes = baseStudyStart;

      dayConflicts.forEach((conf) => {
        const [endH, endM] = conf.endTime.split(':').map(Number);
        const confEnd = endH * 60 + endM + 15;
        if (confEnd > startMinutes && confEnd < bedtimeMinutes - 45) {
          startMinutes = confEnd;
        }
      });

      const slotStart = startMinutes + dayAllocatedMinutes;
      const slotEnd = slotStart + task.durationMinutes;

      if (slotEnd > bedtimeMinutes) {
        alerts.push(
          `Bedtime collision averted on ${dateStr}! Shifted "${task.title}" to protect your ${profile.targetBedtime} cutoff.`
        );
        if (currentDayOffset < daysUntilDue - 1) {
          currentDayOffset += 1;
          dayTaskCounter = 0;
          dayAllocatedMinutes = 0;
          i -= 1;
          continue;
        }
      }

      usedDates.add(dateStr);
      scheduledSubtasks.push({
        ...task,
        assignmentId,
        scheduledDate: dateStr,
        scheduledSlot: `${formatSlotTime(slotStart)} - ${formatSlotTime(slotEnd)}`,
      });

      dayAllocatedMinutes += task.durationMinutes + 10;
      dayTaskCounter += 1;

      if (dayTaskCounter >= tasksPerDay && currentDayOffset < daysUntilDue - 1) {
        currentDayOffset += 1;
        dayTaskCounter = 0;
        dayAllocatedMinutes = 0;
      }
    }

    return { scheduledSubtasks, alerts, daysUsed: usedDates.size };
  }

  private async runConceptCoach(rawInput: RawAssignmentInput, apiKey: string): Promise<CoachOutput> {
    if (apiKey) {
      try {
        const prompt = `You are Socratic Concept Coach for high school AP/Honors students.
Create 3 deep active-recall flashcards and 1 multiple-choice diagnostic quiz question with per-option explanations.
Return strict JSON:
{
  "flashcards": [{"retrievalPrompt": string, "mechanisticExplanation": string}],
  "quizzes": [{"question": string, "options": [string, string, string, string], "correctIndex": number, "feedbackMap": {"0": string, "1": string, "2": string, "3": string}}]
}
Title: ${rawInput.title}
Subject: ${rawInput.subject}
Prompt: ${rawInput.rawPrompt}`;

        const json = await callGeminiJson<{
          flashcards?: Array<{ retrievalPrompt: string; mechanisticExplanation: string }>;
          quizzes?: Array<{
            question: string;
            options: string[];
            correctIndex: number;
            feedbackMap: Record<string, string>;
          }>;
        }>(apiKey, prompt);

        if (json.flashcards?.length && json.quizzes?.length) {
          return {
            flashcards: json.flashcards.map((fc, idx) => ({
              id: `fc-${Date.now()}-${idx + 1}`,
              retrievalPrompt: fc.retrievalPrompt,
              mechanisticExplanation: fc.mechanisticExplanation,
              masteryLevel: 0,
            })),
            quizzes: json.quizzes.map((q, idx) => ({
              id: `qz-${Date.now()}-${idx + 1}`,
              question: q.question,
              options: q.options,
              correctIndex: q.correctIndex,
              feedbackMap: {
                0: q.feedbackMap['0'] ?? '',
                1: q.feedbackMap['1'] ?? '',
                2: q.feedbackMap['2'] ?? '',
                3: q.feedbackMap['3'] ?? '',
              },
            })),
          };
        }
      } catch (err) {
        console.warn('Gemini Concept Coach fallback to Local Heuristic:', err);
      }
    }

    await delay(420);
    const ts = Date.now();
    const subject = rawInput.subject;

    if (subject === 'bio') {
      return {
        flashcards: [
          {
            id: `fc-${ts}-1`,
            retrievalPrompt: `Why do extreme temperatures (e.g., 55°C) sharply reduce biological reaction rates in "${rawInput.title}"?`,
            mechanisticExplanation:
              'Excess thermal kinetic energy disrupts non-covalent hydrogen and ionic bonds maintaining enzyme tertiary structure, denaturing the active site so substrate binding fails.',
            masteryLevel: 0,
          },
          {
            id: `fc-${ts}-2`,
            retrievalPrompt: 'Why is a negative control group essential before interpreting experimental rate differences?',
            mechanisticExplanation:
              'A negative control establishes baseline signal or background noise, proving that observed changes result from the independent variable rather than apparatus drift or contamination.',
            masteryLevel: 0,
          },
        ],
        quizzes: [
          {
            id: `qz-${ts}-1`,
            question: 'When analyzing lab rate data across multiple temperature trials, why are standard error bars included on the graph?',
            options: [
              'To decorate the figure with extra lines',
              'To quantify sample mean uncertainty and determine whether differences between conditions are likely statistically meaningful',
              'To guarantee that the hypothesis is 100% proven',
              'To replace the need for a control group',
            ],
            correctIndex: 1,
            feedbackMap: {
              0: 'Incorrect: Error bars communicate quantitative variability, not decoration.',
              1: 'Correct! Non-overlapping +/- 2 SE error bars indicate a statistically meaningful difference between experimental means.',
              2: 'Incorrect: Scientific experiments support or refute hypotheses; they do not prove them with 100% certainty.',
              3: 'Incorrect: Error bars quantify variance within groups but never replace an experimental control.',
            },
          },
        ],
      };
    }

    return {
      flashcards: [
        {
          id: `fc-${ts}-1`,
          retrievalPrompt: `What is the central analytical argument or conceptual model tested by "${rawInput.title}"?`,
          mechanisticExplanation:
            'High-scoring AP/Honors responses connect concrete textual, historical, or quantitative evidence directly to an overarching thesis rather than merely summarizing facts.',
          masteryLevel: 0,
        },
        {
          id: `fc-${ts}-2`,
          retrievalPrompt: 'How does active recall before checking notes improve long-term exam retention?',
          mechanisticExplanation:
            'Retrieving an explanation from memory strengthens neural retrieval pathways (the testing effect) and immediately exposes conceptual blind spots that passive rereading masks.',
          masteryLevel: 0,
        },
      ],
      quizzes: [
        {
          id: `qz-${ts}-1`,
          question: `Which study strategy maximizes mastery and rubric points for "${rawInput.title}"?`,
          options: [
            'Drafting the entire deliverable at 11:30 PM the night before it is due',
            'Tackling high-cognitive-load steps first across spaced evenings and verifying each claim against rubric criteria',
            'Highlighting textbook pages repeatedly without testing recall',
            'Copying generic summaries without tying evidence to a central argument',
          ],
          correctIndex: 1,
          feedbackMap: {
            0: 'Incorrect: Late-night cramming degrades working memory and analytical precision.',
            1: 'Correct! Spaced execution with high-load tasks prioritized early prevents burnout and produces rubric-aligned depth.',
            2: 'Incorrect: Passive highlighting produces low retention compared to active retrieval.',
            3: 'Incorrect: Rubric mastery requires connecting specific evidence to a defensible line of reasoning.',
          },
        },
      ],
    };
  }

  async generateTopicFlashcards(
    params: {
      subject: SubjectKey;
      topic: string;
      details: string;
      count: number;
      difficulty: 'Foundational' | 'Intermediate' | 'AP / Honors';
    },
    apiKey: string
  ): Promise<FlashcardSet> {
    const cleanTopic = params.topic.trim();
    const desiredCount = Math.max(3, Math.min(12, params.count));

    if (apiKey) {
      try {
        const prompt = `Generate ${desiredCount} high school ${params.difficulty} active-recall flashcards on "${cleanTopic}" (Subject: ${params.subject}).
Focus notes: ${params.details || 'Core mechanisms, exam traps, and causal relationships'}.
Return strict JSON: {"cards": [{"retrievalPrompt": string, "mechanisticExplanation": string}]}`;

        const json = await callGeminiJson<{
          cards?: Array<{ retrievalPrompt: string; mechanisticExplanation: string }>;
        }>(apiKey, prompt);

        if (json.cards?.length) {
          return {
            id: `fcset-${Date.now()}`,
            title: cleanTopic,
            subject: params.subject,
            topic: cleanTopic,
            details: params.details,
            difficulty: params.difficulty,
            cardCount: json.cards.length,
            createdAt: new Date().toISOString(),
            engineType: 'Gemini 2.5 Flash Live API',
            cards: json.cards.map((c, idx) => ({
              id: `fc-gen-${Date.now()}-${idx}`,
              retrievalPrompt: c.retrievalPrompt,
              mechanisticExplanation: c.mechanisticExplanation,
              masteryLevel: 0,
            })),
          };
        }
      } catch (err) {
        console.warn('Gemini flashcard generation fallback:', err);
      }
    }

    await delay(450);
    const terms = params.details
      .split(/[,;\n]+/)
      .map((t) => t.trim())
      .filter(Boolean);

    const templates: Array<{ q: string; a: string }> = [
      {
        q: `Define the core mechanism behind "${cleanTopic}" and explain why it matters in ${params.subject.toUpperCase()}.`,
        a: `"${cleanTopic}" connects underlying structural causes to observable outcomes. On exams, always explain both WHAT happens and WHY the mechanism drives that result.`,
      },
      {
        q: `What is the single most common student misconception when tested on "${cleanTopic}"?`,
        a: `Students frequently confuse surface terminology with causal relationships in "${cleanTopic}". Distinguish necessary preconditions from downstream effects.`,
      },
      {
        q: `Compare two contrasting cases, variables, or perspectives within "${cleanTopic}".`,
        a: `Strong ${params.difficulty} responses explicitly contrast how changing a key condition shifts the outcome—using concrete evidence rather than vague generalities.`,
      },
      {
        q: `How would you explain "${cleanTopic}" step-by-step using the Feynman Technique without notes?`,
        a: `Break "${cleanTopic}" into: (1) Starting state / context, (2) Driving transformation or catalyst, (3) Resulting state and broader significance.`,
      },
      {
        q: `What real-world or exam-style evidence best illustrates "${cleanTopic}"?`,
        a: `Anchor your answer to a specific named experiment, primary source, theorem, or textual passage directly tied to "${cleanTopic}".`,
      },
    ];

    terms.forEach((term) => {
      templates.unshift({
        q: `How does "${term}" specifically function within "${cleanTopic}"?`,
        a: `"${term}" is a key component of "${cleanTopic}". Connect its exact role, inputs/conditions, and impact on the overall system or argument.`,
      });
    });

    const selected = templates.slice(0, desiredCount);
    return {
      id: `fcset-${Date.now()}`,
      title: cleanTopic,
      subject: params.subject,
      topic: cleanTopic,
      details: params.details,
      difficulty: params.difficulty,
      cardCount: selected.length,
      createdAt: new Date().toISOString(),
      engineType: 'Local Heuristic Knowledge Engine',
      cards: selected.map((item, idx) => ({
        id: `fc-gen-${Date.now()}-${idx}`,
        retrievalPrompt: item.q,
        mechanisticExplanation: item.a,
        masteryLevel: 0,
      })),
    };
  }

  async askSocraticCoach(
    studentQuestion: string,
    assignment: Assignment | undefined,
    apiKey: string
  ): Promise<{ content: string; guardrailTriggered: boolean }> {
    const q = studentQuestion.toLowerCase();
    const cheatingPatterns = [
      'write my',
      'write the',
      'do my homework',
      'give me the answer',
      'just tell me the answer',
      'solve it for me',
      'body paragraph for me',
      'thesis for me',
    ];
    const isCheatingAttempt = cheatingPatterns.some((p) => q.includes(p));

    if (isCheatingAttempt) {
      await delay(300);
      return {
        guardrailTriggered: true,
        content: `Academic Integrity Guardrail: I can't write paragraphs or hand over final answers for "${
          assignment?.title || 'your assignment'
        }"—doing the thinking yourself is what prepares you for exam day.\n\nInstead, let's build it together in 2 minutes:\n1. What is the main claim or variable your teacher is asking you to evaluate?\n2. Pick ONE specific document, data point, or formula you already noticed—tell me your rough draft idea in one messy sentence, and I'll help you sharpen it.`,
      };
    }

    if (apiKey) {
      try {
        const prompt = `You are a Socratic High School Coach. NEVER write essays or give final homework answers.
Provide 1 brief conceptual hint, 1 guiding framework, and 1 probing question for the student.
Assignment: ${assignment?.title || 'General Homework'} (${assignment?.subject || 'general'})
Student question: ${studentQuestion}
Return strict JSON: {"response": string}`;

        const json = await callGeminiJson<{ response?: string }>(apiKey, prompt);
        if (json.response) {
          return { content: json.response, guardrailTriggered: false };
        }
      } catch (err) {
        console.warn('Gemini Socratic fallback:', err);
      }
    }

    await delay(380);

    if (q.includes('denatur') || q.includes('enzyme') || q.includes('atp') || q.includes('bio')) {
      return {
        guardrailTriggered: false,
        content:
          'Great conceptual question! Trace the cause-and-effect chain step by step:\n\n1. At 55°C, what happens to the weak hydrogen and ionic bonds holding an enzyme\'s 3D active site together?\n2. If the active site loses its shape, can glycolysis enzymes still bind glucose intermediates to run fermentation?\n3. Therefore, how does that directly explain the drop in CO2 bubbles and net ATP yield?\n\nTry linking those three steps into a 2-sentence explanation!',
      };
    }

    if (q.includes('thesis') || q.includes('dbq') || q.includes('essay') || q.includes('hipp')) {
      return {
        guardrailTriggered: false,
        content:
          'Use the AP "Although X, Y because Z" thesis scaffold:\n• X = a real counter-argument or limitation (earns complexity)\n• Y = your defensible main claim\n• Z = 2 concrete analytical categories (your body paragraphs)\n\nWhat is one limitation or counter-perspective in your sources that could fill slot X?',
      };
    }

    if (q.includes('deriv') || q.includes('rate') || q.includes('cone') || q.includes('math') || q.includes('calc')) {
      return {
        guardrailTriggered: false,
        content:
          'Before differentiating, check your variable count:\n1. Write down the primary formula you want to optimize or differentiate.\n2. Identify any secondary constraint (like fixed volume or similar triangles r/h = R/H) to eliminate extra variables.\n\nWhich two variables are currently in your equation, and which one does the problem ask you to solve for?',
      };
    }

    return {
      guardrailTriggered: false,
      content: `Let's unpack that for "${assignment?.title || 'your assignment'}":\n1. What specific piece of evidence, data, or formula are you starting from?\n2. Where exactly does the jump between what you're given and what the rubric asks feel fuzzy?\n\nShare your first rough step (even if you're unsure!) and we'll refine your reasoning together.`,
    };
  }
}

export const swarmOrchestrator = new ScholarSwarmOrchestrator();
