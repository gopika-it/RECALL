import React, { useEffect, useState } from 'react';
import { Check, X, ArrowRight, Sparkles, CheckCircle2 } from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import { quizApi, mapQuizQuestions } from '../services/quizApi';
import { preferencesApi } from '../services/preferencesApi';
import { QuizQuestion, QuizResultSummary } from '../types';
import { TopBar } from '../components/Navigation/TopBar';

type QuizAnswer = { questionId: string; selectedIndex: number };

export const QuizSessionScreen: React.FC = () => {
  const {
    selectedQuizConceptId,
    selectedQuizResourceId,
    selectedQuizType,
    selectedQuizQuestionCount,
    selectedQuizDifficulty,
    setLastQuizResult,
    navigateTo,
    goBack,
  } = useLearning();
  const [quizId, setQuizId] = useState<string | null>(null);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<QuizAnswer[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [hasAnswered, setHasAnswered] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [instantExplanations, setInstantExplanations] = useState(true);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);
    setQuizId(null);
    setQuizQuestions([]);
    setAnswers([]);
    setCurrentIndex(0);
    setSelectedOption(null);
    setHasAnswered(false);

    Promise.all([
      quizApi.generate({
        conceptId: selectedQuizConceptId || undefined,
        materialId: selectedQuizResourceId || undefined,
        type: selectedQuizType,
        numberOfQuestions: selectedQuizQuestionCount,
        difficulty: selectedQuizDifficulty,
        avoidPreviousQuestions: selectedQuizType === 'weak',
      }),
      preferencesApi.get(),
    ])
      .then(([quiz, preferences]) => {
        if (!active) return;
        setInstantExplanations(preferences.instantQuizExplanations);
        const questions = mapQuizQuestions(quiz.questions);
        if (!questions.length) {
          setError('The quiz service returned no questions. Try a different topic or quiz type.');
          return;
        }
        setQuizId(quiz.quizId);
        setQuizQuestions(questions);
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : 'Unable to generate your quiz.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    selectedQuizConceptId,
    selectedQuizResourceId,
    selectedQuizType,
    selectedQuizQuestionCount,
    selectedQuizDifficulty,
  ]);

  const currentQuestion = quizQuestions[currentIndex];
  const totalQuestions = quizQuestions.length;
  const progressPercent = totalQuestions ? ((currentIndex + 1) / totalQuestions) * 100 : 0;
  const isCorrect = currentQuestion !== undefined && selectedOption === currentQuestion.correctIndex;
  const revealAnswer = hasAnswered && instantExplanations;

  const handleSelectOption = (index: number) => {
    if (!currentQuestion || hasAnswered) return;
    setSelectedOption(index);
    setHasAnswered(true);
    setAnswers((previous) => [
      ...previous,
      { questionId: currentQuestion.id, selectedIndex: index },
    ]);
  };

  const handleNext = async () => {
    if (currentIndex < totalQuestions - 1) {
      setCurrentIndex((index) => index + 1);
      setSelectedOption(null);
      setHasAnswered(false);
      return;
    }

    if (!quizId) {
      setError('The quiz session could not be identified. Please generate a new quiz.');
      return;
    }

    setIsEvaluating(true);
    setError(null);
    try {
      const result = await quizApi.evaluate(quizId, answers);
      const normalizedResult: QuizResultSummary = {
        ...result,
        conceptId: result.conceptId || '',
        conceptTitle: result.conceptTitle || 'Quiz',
      };
      setLastQuizResult(normalizedResult);
      navigateTo('quiz-result');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to save quiz results.');
    } finally {
      setIsEvaluating(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] max-w-md mx-auto px-5 pt-12 text-center text-xs text-[#717582]">
        Generating questions from your learning material...
      </div>
    );
  }

  if (error && !currentQuestion) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] max-w-md mx-auto px-5 pt-12 text-center">
        <p role="alert" className="text-sm text-red-700">{error}</p>
        <button onClick={goBack} className="mt-4 py-2 px-4 rounded-xl bg-[#ECE7F9] text-[#6C5CE7] text-xs font-semibold">
          Go Back
        </button>
      </div>
    );
  }

  if (!currentQuestion) return null;

  const optionLabels = ['A', 'B', 'C', 'D'];

  return (
    <div id="screen-quiz-session" className="min-h-screen pb-12 bg-[#FAF8F5] max-w-md mx-auto">
      <TopBar title="Quiz Session" subtitle="Answer to test your recall" showBack />
      <div className="px-5 pt-4 flex flex-col justify-between min-h-[calc(100dvh-64px)]">
      <div>
        <div className="flex items-center justify-between mb-3 text-xs text-[#8A8F9E]">
          <button onClick={goBack} className="text-xs font-semibold text-[#717582] hover:text-[#1E1F24]">
            Exit Quiz
          </button>
          <span className="font-semibold text-[#1E1F24]">
            Question {currentIndex + 1} of {totalQuestions}
          </span>
          <span className="text-[11px] text-[#7C6EE6] font-medium truncate max-w-[100px]">
            {currentQuestion.conceptTitle}
          </span>
          </div>
        </div>

        <div className="w-full bg-[#EAE6DF] h-1.5 rounded-full overflow-hidden mb-6">
          <div
            className="bg-[#7C6EE6] h-full rounded-full transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="p-5 rounded-3xl bg-white border border-[#EAE6DF] shadow-[0_4px_20px_rgba(0,0,0,0.03)] mb-5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#7C6EE6] block mb-2">
            {currentQuestion.conceptTitle}
          </span>
          <h2 className="text-base font-bold font-display text-[#1E1F24] leading-snug">
            {currentQuestion.question}
          </h2>
        </div>

        <div className="space-y-2.5">
          {currentQuestion.options.map((option, index) => {
            const isThisSelected = selectedOption === index;
            const isThisCorrect = index === currentQuestion.correctIndex;
            let optionStyle = 'bg-white border-[#EAE6DF] text-[#2D3142] hover:border-[#7C6EE6]/60';
            if (revealAnswer) {
              if (isThisCorrect) optionStyle = 'bg-[#EDFBF2] border-[#2ECC71] text-[#1E1F24] font-medium';
              else if (isThisSelected) optionStyle = 'bg-[#FDF2F2] border-[#E74C3C] text-[#1E1F24]';
              else optionStyle = 'bg-white/60 border-[#EAE6DF] text-[#A0A4B0] opacity-60';
            }

            return (
              <button
                key={`${currentQuestion.id}-${index}`}
                id={`quiz-option-${index}`}
                disabled={hasAnswered}
                onClick={() => handleSelectOption(index)}
                className={`w-full p-3.5 rounded-2xl border text-left flex items-center justify-between transition-all ${optionStyle} shadow-xs`}
              >
                <div className="flex items-center gap-3">
                  <span className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${
                    revealAnswer && isThisCorrect
                      ? 'bg-[#2ECC71] text-white'
                      : revealAnswer && isThisSelected
                        ? 'bg-[#E74C3C] text-white'
                        : 'bg-[#FAF8F5] text-[#717582] border border-[#EAE6DF]'
                  }`}>
                    {optionLabels[index]}
                  </span>
                  <span className="text-xs">{option}</span>
                </div>
                {revealAnswer && isThisCorrect && <CheckCircle2 className="w-5 h-5 text-[#2ECC71] shrink-0 ml-2" />}
                {revealAnswer && isThisSelected && !isThisCorrect && <X className="w-5 h-5 text-[#E74C3C] shrink-0 ml-2" />}
              </button>
            );
          })}
        </div>

        {revealAnswer && (
          <div className={`mt-4 p-4 rounded-3xl border animate-in fade-in duration-200 ${
            isCorrect ? 'bg-[#EDFBF2]/80 border-[#A3E9BE]' : 'bg-[#FAF6FF] border-[#D5CFE8]'
          }`}>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-xs font-bold text-[#5B4EAA]">
                {isCorrect ? 'Correct answer' : 'Review this answer'}
              </span>
            </div>
            <p className="text-xs text-[#393C4A] leading-relaxed mt-1">{currentQuestion.explanation}</p>
          </div>
        )}

        {error && <p role="alert" className="text-xs text-red-700 mt-3">{error}</p>}
      </div>

      <div className="pt-6">
        {hasAnswered && (
          <button
            id="quiz-next-question-btn"
            onClick={() => void handleNext()}
            disabled={isEvaluating}
            className="w-full py-4 px-6 rounded-2xl bg-[#7C6EE6] hover:bg-[#6C5CE7] disabled:opacity-60 active:scale-[0.99] text-white font-medium text-sm shadow-[0_4px_20px_rgba(124,110,230,0.25)] flex items-center justify-center gap-2 transition-all"
          >
            <span>
              {isEvaluating
                ? 'Saving results...'
                : currentIndex < totalQuestions - 1
                  ? 'Next Question'
                  : 'View Results'}
            </span>
            {!isEvaluating && <ArrowRight className="w-4 h-4" />}
          </button>
        )}
      </div>
    </div>
  );
};
