import React, { useEffect, useState } from 'react';
import { AlertTriangle, ArrowRight, BookOpen, Check, ChevronDown, ChevronUp, RefreshCw } from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import { TopBar } from '../components/Navigation/TopBar';
import { focusedRevisionApi } from '../services/focusedRevisionApi';
import { progressApi } from '../services/progressApi';
import { FocusedRevisionTopic } from '../services/focusedRevisionApi';

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString();
}

export const FocusedRevisionScreen: React.FC = () => {
  const { navigateTo } = useLearning();
  const [topics, setTopics] = useState<FocusedRevisionTopic[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [ratingId, setRatingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);
    focusedRevisionApi.get()
      .then((result) => {
        if (!active) return;
        setTopics(result);
        setExpandedId((current) => result.some((topic) => topic.id === current) ? current : result[0]?.id || null);
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : 'Unable to load quiz mistakes.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [retryKey]);

  const rateReview = async (concept: FocusedRevisionTopic, remembered: boolean) => {
    if (ratingId) return;
    setRatingId(concept.id);
    setNotice(null);
    setError(null);
    try {
      await progressApi.rate(concept.id, remembered);
      setNotice(`Review rating saved for ${concept.title}.`);
      setRetryKey((current) => current + 1);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to save this review rating.');
    } finally {
      setRatingId(null);
    }
  };

  return (
    <div id="screen-focused-revision" className="min-h-screen pb-24 bg-[#FAF8F5] max-w-3xl mx-auto">
      <TopBar title="Focused Revision" subtitle="Review topics based on your quiz answers" showBack />
      <div className="px-4 sm:px-6 pt-4 space-y-5">
        {isLoading ? (
          <p className="py-12 text-center text-xs text-[#717582]">Loading your quiz mistakes and revision history...</p>
        ) : error && !topics.length ? (
          <div className="p-5 rounded-3xl bg-white border border-[#EAE6DF] text-center">
            <p role="alert" className="text-xs text-red-700">{error}</p>
            <button onClick={() => setRetryKey((key) => key + 1)} className="mt-3 text-xs font-semibold text-[#6C5CE7]">Retry</button>
          </div>
        ) : topics.length ? (
          <>
            <section className="p-5 rounded-3xl bg-white border border-[#EAE6DF] shadow-xs">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#E67E22]" />
                <h2 className="text-sm font-bold text-[#1E1F24]">Needs Attention</h2>
              </div>
              <p className="mt-1 text-xs text-[#717582]">
                Topics below come from your completed quiz results and are sorted by current accuracy, so improving topics move down the list.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {topics.map((topic) => (
                  <button
                    key={topic.id}
                    onClick={() => setExpandedId(topic.id)}
                    className={`py-1.5 px-3 rounded-full border text-[11px] font-semibold ${expandedId === topic.id ? 'bg-[#7C6EE6] border-[#7C6EE6] text-white' : 'bg-[#FAF8F5] border-[#EAE6DF] text-[#4A4E69]'}`}
                  >
                    {topic.title} · {topic.incorrectQuizAnswers} incorrect
                  </button>
                ))}
              </div>
            </section>

            {notice && <p role="status" className="text-xs text-green-700">{notice}</p>}
            {error && <p role="alert" className="p-3 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700">{error}</p>}

            {topics.map((topic) => {
              const isExpanded = expandedId === topic.id;
              return (
                <article key={topic.id} className="rounded-3xl bg-white border border-[#EAE6DF] shadow-xs overflow-hidden">
                  <button
                    onClick={() => setExpandedId(isExpanded ? null : topic.id)}
                    className="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-3"
                    aria-expanded={isExpanded}
                  >
                    <div className="min-w-0">
                      <span className="text-[10px] font-semibold text-[#7C6EE6] uppercase tracking-wider">
                        {topic.topic || 'Concept'} · {topic.materialTitle}
                      </span>
                      <h3 className="text-base font-bold text-[#1E1F24] mt-1">{topic.title}</h3>
                      <p className="text-[11px] text-[#717582] mt-1">
                        {topic.incorrectQuizAnswers} incorrect answers · {topic.attempts} performance attempts
                        {topic.mastery === null ? '' : ` · ${topic.mastery}% mastery`}
                      </p>
                    </div>
                    {isExpanded ? <ChevronUp className="w-4 h-4 text-[#8A8F9E] shrink-0" /> : <ChevronDown className="w-4 h-4 text-[#8A8F9E] shrink-0" />}
                  </button>

                  {isExpanded && (
                    <div className="px-4 sm:px-5 pb-5 space-y-5">
                      <section>
                        <div className="flex items-center gap-2 mb-2">
                          <BookOpen className="w-4 h-4 text-[#7C6EE6]" />
                          <h4 className="text-xs font-bold uppercase tracking-wider text-[#1E1F24]">Learn Again</h4>
                        </div>
                        <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#EAE6DF]">
                          <p className="text-[10px] font-semibold text-[#7C6EE6]">
                            From your material: {topic.materialTitle}
                          </p>
                          <p className="text-sm text-[#2D3142] leading-relaxed mt-2 whitespace-pre-wrap">
                            {topic.summary || 'This material did not provide an extracted concept summary.'}
                          </p>
                          {topic.keyPoints.length > 0 && (
                            <ul className="mt-3 space-y-1.5 list-disc pl-5 text-xs text-[#4A4E69]">
                              {topic.keyPoints.map((point, index) => <li key={`${topic.id}-point-${index}`}>{point}</li>)}
                            </ul>
                          )}
                          {topic.simpleExample && (
                            <p className="mt-3 text-xs text-[#4A4E69] leading-relaxed">
                              <strong>Material example:</strong> {topic.simpleExample}
                            </p>
                          )}
                        </div>
                        {topic.wrongAnswers.length > 0 ? (
                          <div className="mt-3 space-y-3">
                            {topic.wrongAnswers.map((mistake) => (
                              <div key={mistake.questionId} className="p-4 rounded-2xl border border-[#EAE6DF]">
                                <p className="text-xs font-semibold text-[#1E1F24]">{mistake.question}</p>
                                <p className="mt-2 text-xs text-red-700">
                                  Your answer: {mistake.selectedAnswer || 'No answer recorded'}
                                </p>
                                <p className="mt-1 text-xs text-green-700">
                                  Correct answer: {mistake.correctAnswer || 'No correct answer was saved'}
                                </p>
                                {mistake.explanation && (
                                  <div className="mt-3 pt-3 border-t border-[#F2EFE9]">
                                    <p className="text-[10px] font-semibold text-[#7C6EE6]">
                                      Explanation from {mistake.materialTitle}
                                      {mistake.sourcePage ? ` · page ${mistake.sourcePage}` : ''}
                                    </p>
                                    <p className="text-xs text-[#4A4E69] mt-1 leading-relaxed whitespace-pre-wrap">
                                      {mistake.explanation}
                                    </p>
                                  </div>
                                )}
                                <p className="text-[10px] text-[#8A8F9E] mt-2">Answered incorrectly · {formatDate(mistake.attemptedAt)}</p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-3 text-xs text-[#717582]">
                            No individual wrong answer was retained for this topic; it is included because its recorded quiz mastery is low.
                          </p>
                        )}
                      </section>

                      <section>
                        <div className="flex items-center gap-2 mb-2">
                          <RefreshCw className="w-4 h-4 text-[#7C6EE6]" />
                          <h4 className="text-xs font-bold uppercase tracking-wider text-[#1E1F24]">Practice Again</h4>
                        </div>
                        <p className="text-xs text-[#717582] mb-3">
                          Generate new questions from this concept and its source material. Previously used questions are excluded.
                        </p>
                        <button
                          onClick={() => navigateTo('quiz-session', {
                            conceptId: topic.id,
                            quizType: 'weak',
                            questionCount: 5,
                            difficulty: 'medium',
                          })}
                          className="w-full py-3 rounded-2xl bg-[#7C6EE6] hover:bg-[#6C5CE7] text-white text-xs font-semibold flex items-center justify-center gap-2"
                        >
                          Generate a new targeted quiz <ArrowRight className="w-4 h-4" />
                        </button>
                      </section>

                      <section className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#EAE6DF]">
                        <div className="flex items-center gap-2 mb-3">
                          <Check className="w-4 h-4 text-[#6C5CE7]" />
                          <h4 className="text-xs font-bold uppercase tracking-wider text-[#1E1F24]">Improvement</h4>
                        </div>
                        {topic.previousQuiz && topic.latestQuiz ? (
                          <div className="flex items-center justify-between gap-3 text-xs">
                            <span className="text-[#717582]">Previous quiz · {topic.previousQuiz.percentage}%</span>
                            <ArrowRight className="w-3.5 h-3.5 text-[#8A8F9E]" />
                            <span className={`font-bold ${topic.latestQuiz.percentage >= topic.previousQuiz.percentage ? 'text-green-700' : 'text-red-700'}`}>
                              Latest · {topic.latestQuiz.percentage}%
                            </span>
                          </div>
                        ) : topic.latestQuiz ? (
                          <p className="text-xs text-[#4A4E69]">
                            Latest quiz: {topic.latestQuiz.correct}/{topic.latestQuiz.total} correct ({topic.latestQuiz.percentage}%). Complete another targeted quiz to compare results.
                          </p>
                        ) : (
                          <p className="text-xs text-[#717582]">No quiz result has been recorded for this topic yet.</p>
                        )}
                        {topic.revisionAttempts.length > 0 && (
                          <p className="mt-2 text-[10px] text-[#717582]">
                            Previous self-ratings: {topic.revisionAttempts.map((attempt) => attempt.remembered ? 'Remembered' : 'Needs review').join(' · ')}
                          </p>
                        )}
                      </section>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          disabled={ratingId === topic.id}
                          onClick={() => void rateReview(topic, true)}
                          className="py-2.5 rounded-xl bg-[#EDFBF2] border border-[#A3E9BE] text-green-800 text-xs font-semibold disabled:opacity-50"
                        >
                          {ratingId === topic.id ? 'Saving...' : 'I can recall this'}
                        </button>
                        <button
                          disabled={ratingId === topic.id}
                          onClick={() => void rateReview(topic, false)}
                          className="py-2.5 rounded-xl bg-[#FDF2F2] border border-red-100 text-red-700 text-xs font-semibold disabled:opacity-50"
                        >
                          {ratingId === topic.id ? 'Saving...' : 'Still needs review'}
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </>
        ) : (
          <div className="p-8 rounded-3xl bg-white border border-[#EAE6DF] text-center">
            <Check className="w-8 h-8 text-[#2ECC71] mx-auto" />
            <h2 className="mt-3 text-sm font-bold text-[#1E1F24]">No topics need focused revision</h2>
            <p className="mt-1 text-xs text-[#717582]">
              Topics will appear here when your completed quiz results include incorrect answers or repeated low performance.
            </p>
            <button
              onClick={() => navigateTo('smart-quiz')}
              className="mt-4 py-2.5 px-4 rounded-xl bg-[#ECE7F9] text-[#6C5CE7] text-xs font-semibold"
            >
              Take a quiz
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
