import React, { useEffect, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Layers,
  Loader2,
  Plus,
  RotateCw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useScholar } from '../../context/ScholarContext';
import { SUBJECT_LABELS } from '../../data/presets';
import { swarmOrchestrator } from '../../services/agents';
import type { SocraticMessage, StudyHallTab, SubjectKey } from '../../types/scholar';

export const StudyHallView: React.FC = () => {
  const {
    activeView,
    navigate,
    profile,
    assignments,
    flashcardSets,
    selectedAssignmentId,
    setSelectedAssignmentId,
    updateAssignmentCardMastery,
    generateTopicDeck,
    updateSetCardMastery,
    deleteFlashcardSet,
  } = useScholar();

  const currentTab: StudyHallTab =
    activeView === 'quizzes' ? 'quizzes' : activeView === 'unstuck' ? 'unstuck' : 'flashcards';

  // Deck mode: either an Assignment's flashcards or a Custom Topic FlashcardSet
  const [deckSource, setDeckSource] = useState<'assignment' | 'custom'>('assignment');
  const [selectedSetId, setSelectedSetId] = useState<string>(flashcardSets[0]?.id ?? '');
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  // Custom flashcard generator modal/panel toggle
  const [showGenerator, setShowGenerator] = useState(false);
  const [genTopic, setGenTopic] = useState('');
  const [genSubject, setGenSubject] = useState<SubjectKey>('bio');
  const [genDetails, setGenDetails] = useState('');
  const [genCount, setGenCount] = useState(5);
  const [genDifficulty, setGenDifficulty] = useState<'Foundational' | 'Intermediate' | 'AP / Honors'>(
    'AP / Honors'
  );
  const [isGenerating, setIsGenerating] = useState(false);

  // Quiz state
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);

  // Socratic Chat state
  const [chatInput, setChatInput] = useState('');
  const [isAskingCoach, setIsAskingCoach] = useState(false);
  const [messages, setMessages] = useState<SocraticMessage[]>([
    {
      id: 'welcome-coach',
      role: 'coach',
      content:
        "Welcome! Which step, document, or equation are you stuck on right now? Share where your thinking starts, and I'll give you a guiding framework to solve it yourself.",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const activeAssignment =
    assignments.find((a) => a.id === selectedAssignmentId) ?? assignments[0];
  const activeCustomSet =
    flashcardSets.find((s) => s.id === selectedSetId) ?? flashcardSets[0];

  const cards =
    deckSource === 'assignment'
      ? activeAssignment?.flashcards ?? []
      : activeCustomSet?.cards ?? [];
  const quizzes = activeAssignment?.quizzes ?? [];

  useEffect(() => {
    setCardIndex(0);
    setIsFlipped(false);
  }, [selectedAssignmentId, selectedSetId, deckSource]);

  useEffect(() => {
    setQuizIndex(0);
    setSelectedOption(null);
  }, [selectedAssignmentId]);

  const safeCardIndex = Math.min(cardIndex, Math.max(0, cards.length - 1));
  const currentCard = cards[safeCardIndex];
  const safeQuizIndex = Math.min(quizIndex, Math.max(0, quizzes.length - 1));
  const currentQuiz = quizzes[safeQuizIndex];

  const handleGenerateDeck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!genTopic.trim()) return;
    setIsGenerating(true);
    try {
      const created = await generateTopicDeck({
        subject: genSubject,
        topic: genTopic,
        details: genDetails,
        count: genCount,
        difficulty: genDifficulty,
      });
      setDeckSource('custom');
      setSelectedSetId(created.id);
      setGenTopic('');
      setGenDetails('');
      setShowGenerator(false);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAskSocratic = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed || isAskingCoach) return;

    const studentMsg: SocraticMessage = {
      id: `s-${Date.now()}`,
      role: 'student',
      content: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages((prev) => [...prev, studentMsg]);
    setChatInput('');
    setIsAskingCoach(true);

    try {
      const reply = await swarmOrchestrator.askSocraticCoach(
        trimmed,
        activeAssignment,
        profile.geminiApiKey
      );
      setMessages((prev) => [
        ...prev,
        {
          id: `c-${Date.now()}`,
          role: 'coach',
          content: reply.content,
          guardrailTriggered: reply.guardrailTriggered,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsAskingCoach(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Assignment Selector */}
      <div className="saas-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-indigo-700 text-xs font-bold uppercase tracking-wider mb-0.5">
            <Sparkles className="w-4 h-4" />
            <span>Socratic Concept Coach</span>
          </div>
          <h2 className="text-lg font-bold text-[#172033]">
            Active Recall, Diagnostic Quizzes & Socratic Tutoring
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label htmlFor="study-asg-sel" className="text-xs font-semibold text-slate-600">
            Assignment Context:
          </label>
          <select
            id="study-asg-sel"
            value={activeAssignment?.id ?? ''}
            onChange={(e) => setSelectedAssignmentId(e.target.value)}
            className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-600 shadow-sm"
          >
            {assignments.map((a) => (
              <option key={a.id} value={a.id}>
                {SUBJECT_LABELS[a.subject]}: {a.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-xl space-x-1 text-xs">
        <button
          onClick={() => navigate('flashcards')}
          className={`px-4 py-2 rounded-lg font-semibold flex items-center space-x-1.5 transition cursor-pointer ${
            currentTab === 'flashcards'
              ? 'bg-white text-indigo-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Active Recall (3D Cards)</span>
        </button>
        <button
          onClick={() => navigate('quizzes')}
          className={`px-4 py-2 rounded-lg font-semibold flex items-center space-x-1.5 transition cursor-pointer ${
            currentTab === 'quizzes'
              ? 'bg-white text-indigo-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <CheckSquare className="w-3.5 h-3.5" />
          <span>Diagnostic Quiz</span>
        </button>
        <button
          onClick={() => navigate('unstuck')}
          className={`px-4 py-2 rounded-lg font-semibold flex items-center space-x-1.5 transition cursor-pointer ${
            currentTab === 'unstuck'
              ? 'bg-white text-indigo-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Socratic Coach</span>
        </button>
      </div>

      {/* TAB 1: FLASHCARDS */}
      {currentTab === 'flashcards' && (
        <div className="space-y-5">
          {/* Deck Switcher & Generator Trigger */}
          <div className="saas-card p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button
                onClick={() => setDeckSource('assignment')}
                className={`px-3 py-1.5 rounded-lg font-semibold border transition cursor-pointer ${
                  deckSource === 'assignment'
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                Assignment Deck ({activeAssignment?.flashcards.length ?? 0})
              </button>
              <button
                onClick={() => setDeckSource('custom')}
                className={`px-3 py-1.5 rounded-lg font-semibold border transition cursor-pointer ${
                  deckSource === 'custom'
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                Topic Decks ({flashcardSets.length})
              </button>

              {deckSource === 'custom' && flashcardSets.length > 0 && (
                <div className="flex items-center space-x-1.5">
                  <select
                    value={activeCustomSet?.id ?? ''}
                    onChange={(e) => setSelectedSetId(e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                  >
                    {flashcardSets.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title} ({s.cards.length} cards)
                      </option>
                    ))}
                  </select>
                  {activeCustomSet && flashcardSets.length > 1 && (
                    <button
                      onClick={() => deleteFlashcardSet(activeCustomSet.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                      title="Delete topic deck"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>

            <button
              onClick={() => setShowGenerator((v) => !v)}
              className="px-3.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold flex items-center space-x-1.5 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showGenerator ? 'Close Generator' : 'Generate New Topic Deck'}</span>
            </button>
          </div>

          {/* Topic Flashcard Generator Form */}
          {showGenerator && (
            <form
              onSubmit={handleGenerateDeck}
              className="agent-panel-tinted p-5 space-y-3.5 text-xs"
            >
              <div className="font-bold text-indigo-950 flex items-center space-x-1.5">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <span>AI Topic Flashcard Deck Generator</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Topic Name</label>
                  <input
                    type="text"
                    required
                    value={genTopic}
                    onChange={(e) => setGenTopic(e.target.value)}
                    placeholder="e.g. Cellular Respiration & ATP"
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Subject</label>
                  <select
                    value={genSubject}
                    onChange={(e) => setGenSubject(e.target.value as SubjectKey)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs"
                  >
                    <option value="bio">AP Biology</option>
                    <option value="apush">AP U.S. History</option>
                    <option value="math">AP Calculus</option>
                    <option value="lit">AP English Lit</option>
                    <option value="chem">AP Chemistry</option>
                    <option value="general">Honors General</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Cards</label>
                    <input
                      type="number"
                      min={3}
                      max={12}
                      value={genCount}
                      onChange={(e) => setGenCount(Number(e.target.value))}
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Level</label>
                    <select
                      value={genDifficulty}
                      onChange={(e) =>
                        setGenDifficulty(
                          e.target.value as 'Foundational' | 'Intermediate' | 'AP / Honors'
                        )
                      }
                      className="w-full bg-white border border-slate-200 rounded-lg px-2 py-2 text-xs"
                    >
                      <option value="Foundational">Foundational</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="AP / Honors">AP / Honors</option>
                    </select>
                  </div>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Key Terms / Study Focus (comma-separated)
                </label>
                <input
                  type="text"
                  value={genDetails}
                  onChange={(e) => setGenDetails(e.target.value)}
                  placeholder="e.g. Glycolysis, Krebs Cycle, Oxidative Phosphorylation, NAD+"
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isGenerating}
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center space-x-1.5 cursor-pointer"
                >
                  {isGenerating ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>{isGenerating ? 'Synthesizing...' : 'Generate Flashcards'}</span>
                </button>
              </div>
            </form>
          )}

          {/* 3D Interactive Flashcard Stage */}
          {!currentCard ? (
            <div className="saas-card p-10 text-center text-xs text-slate-500">
              No flashcards in this deck yet. Generate a deck above or deconstruct an assignment!
            </div>
          ) : (
            <div className="max-w-2xl mx-auto space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-500 px-1">
                <span>
                  Card <strong className="text-[#172033]">{safeCardIndex + 1}</strong> of{' '}
                  <strong>{cards.length}</strong>
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold text-[11px]">
                  Mastery: {currentCard.masteryLevel}/3
                </span>
              </div>

              <div className="flashcard-scene">
                <div
                  onClick={() => setIsFlipped((f) => !f)}
                  className={`flashcard-card ${isFlipped ? 'is-flipped' : ''}`}
                >
                  {/* Front */}
                  <div className="flashcard-face p-7">
                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                      <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-semibold">
                        RETRIEVAL PROMPT
                      </span>
                      <span>Click to flip</span>
                    </div>
                    <p className="text-base md:text-lg font-bold text-[#172033] leading-relaxed my-4">
                      {currentCard.retrievalPrompt}
                    </p>
                    <div className="text-[11px] text-slate-400 flex items-center justify-between pt-3 border-t border-slate-100">
                      <span>Try explaining aloud before revealing</span>
                      <span className="inline-flex items-center space-x-1 text-indigo-600 font-semibold">
                        <RotateCw className="w-3.5 h-3.5" />
                        <span>Flip</span>
                      </span>
                    </div>
                  </div>

                  {/* Back */}
                  <div className="flashcard-face flashcard-face-back p-7">
                    <div className="flex items-center justify-between text-[11px] font-mono text-indigo-600">
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold">
                        MECHANISTIC EXPLANATION
                      </span>
                      <span>Click to flip back</span>
                    </div>
                    <p className="text-sm md:text-base text-slate-800 leading-relaxed my-4">
                      {currentCard.mechanisticExplanation}
                    </p>
                    <div className="text-[11px] text-slate-500 flex items-center justify-between pt-3 border-t border-indigo-100">
                      <span>Did you recall the core mechanism?</span>
                      <span className="text-indigo-600 font-semibold">Rate below</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <button
                  onClick={() => {
                    setCardIndex((i) => Math.max(0, i - 1));
                    setIsFlipped(false);
                  }}
                  disabled={safeCardIndex === 0}
                  className="px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 text-xs font-semibold text-slate-700 flex items-center space-x-1 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => {
                      if (deckSource === 'assignment' && activeAssignment) {
                        updateAssignmentCardMastery(activeAssignment.id, currentCard.id, -1);
                      } else if (activeCustomSet) {
                        updateSetCardMastery(activeCustomSet.id, currentCard.id, -1);
                      }
                    }}
                    className="px-3 py-2 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-xs font-semibold cursor-pointer"
                  >
                    Needs Review
                  </button>
                  <button
                    onClick={() => {
                      if (deckSource === 'assignment' && activeAssignment) {
                        updateAssignmentCardMastery(activeAssignment.id, currentCard.id, 1);
                      } else if (activeCustomSet) {
                        updateSetCardMastery(activeCustomSet.id, currentCard.id, 1);
                      }
                    }}
                    className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center space-x-1 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Got It! (+1 Mastery)</span>
                  </button>
                </div>

                <button
                  onClick={() => {
                    setCardIndex((i) => Math.min(cards.length - 1, i + 1));
                    setIsFlipped(false);
                  }}
                  disabled={safeCardIndex >= cards.length - 1}
                  className="px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 text-xs font-semibold text-slate-700 flex items-center space-x-1 cursor-pointer"
                >
                  <span>Next</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: DIAGNOSTIC QUIZ */}
      {currentTab === 'quizzes' && (
        <div className="max-w-3xl mx-auto">
          {!currentQuiz ? (
            <div className="saas-card p-10 text-center text-xs text-slate-500">
              No diagnostic quizzes for this assignment yet.
            </div>
          ) : (
            <div className="saas-card p-6 space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold">
                  Question {safeQuizIndex + 1} of {quizzes.length}
                </span>
                {selectedOption !== null && (
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] ${
                      selectedOption === currentQuiz.correctIndex
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {selectedOption === currentQuiz.correctIndex
                      ? '✓ Correct'
                      : '✗ Review Explanation'}
                  </span>
                )}
              </div>

              <h3 className="text-sm md:text-base font-bold text-[#172033] leading-snug">
                {currentQuiz.question}
              </h3>

              <div className="space-y-2.5">
                {currentQuiz.options.map((opt, idx) => {
                  const answered = selectedOption !== null;
                  let style =
                    'bg-white hover:bg-indigo-50/40 border-slate-200 text-slate-800';
                  if (answered) {
                    if (idx === currentQuiz.correctIndex) {
                      style = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold';
                    } else if (idx === selectedOption) {
                      style = 'bg-rose-50 border-rose-400 text-rose-900';
                    } else {
                      style = 'bg-slate-50 border-slate-200 text-slate-400';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      disabled={answered}
                      onClick={() => setSelectedOption(idx)}
                      className={`w-full text-left p-3.5 rounded-xl border text-xs md:text-sm transition flex items-start space-x-3 cursor-pointer ${style}`}
                    >
                      <span className="w-6 h-6 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-xs shrink-0 text-slate-700">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>

              {selectedOption !== null && (
                <div
                  className={`p-4 rounded-xl border text-xs leading-relaxed ${
                    selectedOption === currentQuiz.correctIndex
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      : 'bg-amber-50 border-amber-200 text-amber-950'
                  }`}
                >
                  <div className="font-bold mb-1">Concept Explanation:</div>
                  <p>{currentQuiz.feedbackMap[selectedOption]}</p>
                </div>
              )}

              {quizzes.length > 1 && (
                <div className="flex justify-between pt-2">
                  <button
                    disabled={safeQuizIndex === 0}
                    onClick={() => {
                      setQuizIndex((q) => Math.max(0, q - 1));
                      setSelectedOption(null);
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    ← Previous Question
                  </button>
                  <button
                    disabled={safeQuizIndex >= quizzes.length - 1}
                    onClick={() => {
                      setQuizIndex((q) => Math.min(quizzes.length - 1, q + 1));
                      setSelectedOption(null);
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    Next Question →
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SOCRATIC UNSTUCK ASSISTANT */}
      {currentTab === 'unstuck' && (
        <div className="max-w-3xl mx-auto saas-card p-6 space-y-4">
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start space-x-2.5">
            <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Academic Integrity Guardrail Active:</span> The Socratic
              Coach will never generate completed answers, ghostwrite essays, or solve homework
              problems directly. It gives guiding frameworks and questions to build independent
              mastery.
            </div>
          </div>

          <div className="h-72 overflow-y-auto space-y-3 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'student' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`p-3.5 rounded-xl max-w-[85%] space-y-1 whitespace-pre-line ${
                    msg.role === 'student' ? 'chat-bubble-student' : 'chat-bubble-agent'
                  }`}
                >
                  {msg.role === 'coach' && (
                    <div className="flex items-center space-x-1.5 text-indigo-700 font-bold text-[11px]">
                      <Bot className="w-3.5 h-3.5" />
                      <span>
                        {msg.guardrailTriggered
                          ? 'Socratic Coach • Integrity Guardrail'
                          : 'Socratic Concept Coach'}
                      </span>
                    </div>
                  )}
                  <p className="leading-relaxed">{msg.content}</p>
                </div>
              </div>
            ))}
            {isAskingCoach && (
              <div className="text-[11px] text-indigo-600 font-medium flex items-center space-x-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Socratic Coach is crafting a guiding question...</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              'Just write my APUSH DBQ thesis and body paragraph for me.',
              'I am stuck on how to connect enzyme denaturation at 55°C to why ATP production drops.',
              'How do I start setting up a related rates derivative problem?',
            ].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => setChatInput(sample)}
                className="text-[11px] px-2.5 py-1 rounded-full bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 border border-slate-200 transition cursor-pointer"
              >
                Try: &ldquo;{sample.slice(0, 48)}…&rdquo;
              </button>
            ))}
          </div>

          <form onSubmit={handleAskSocratic} className="flex space-x-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask for guidance on a concept, formula, or document perspective..."
              className="flex-1 bg-white border border-slate-200 rounded-lg px-4 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 transition shadow-sm"
            />
            <button
              type="submit"
              disabled={isAskingCoach}
              className="px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center space-x-1.5 transition shadow-sm cursor-pointer"
            >
              <span>Ask Coach</span>
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
