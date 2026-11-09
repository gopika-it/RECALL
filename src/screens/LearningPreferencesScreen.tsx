import React, { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { TopBar } from '../components/Navigation/TopBar';
import { UserPreferences } from '../types';
import { preferencesApi } from '../services/preferencesApi';

const defaults: UserPreferences = {
  dailyStudyTarget: '15 min',
  spacedRepetitionAlgorithm: 'SuperMemo SM-2 (Optimized)',
  memoryDecayAlerts: true,
  instantQuizExplanations: true,
};

export const LearningPreferencesScreen: React.FC = () => {
  const [preferences, setPreferences] = useState<UserPreferences>(defaults);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);
    preferencesApi.get()
      .then((result) => {
        if (active) setPreferences(result);
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : 'Unable to load preferences.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [retryKey]);

  const update = <K extends keyof UserPreferences>(key: K, value: UserPreferences[K]) => {
    setPreferences((current) => ({ ...current, [key]: value }));
    setNotice(null);
  };

  const save = async () => {
    setIsSaving(true);
    setError(null);
    setNotice(null);
    try {
      setPreferences(await preferencesApi.update(preferences));
      setNotice('Your preferences have been saved.');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to save preferences.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div id="screen-learning-preferences" className="min-h-screen pb-24 bg-[#FAF8F5] max-w-md mx-auto">
      <TopBar title="Learning Preferences" subtitle="Personalize your study experience" showBack />

      <div className="px-5 pt-4 space-y-4">
        {error && (
          <div className="p-3 rounded-2xl bg-red-50 border border-red-200">
            <p role="alert" className="text-xs text-red-700">{error}</p>
            <button onClick={() => setRetryKey((key) => key + 1)} className="mt-2 text-xs font-semibold text-[#6C5CE7]">Retry</button>
          </div>
        )}
        {notice && <p role="status" className="text-xs text-green-700">{notice}</p>}
        {isLoading ? (
          <p className="py-10 text-center text-xs text-[#717582]">Loading your saved preferences...</p>
        ) : !error && (
          <>
            <div className="p-4 rounded-3xl bg-white border border-[#EAE6DF] shadow-xs">
              <label className="text-xs font-semibold text-[#1E1F24] block mb-1">Daily Study Target</label>
              <p className="text-[11px] text-[#717582] mb-3">Choose your preferred daily active-recall goal.</p>
              <div className="grid grid-cols-3 gap-2">
                {(['10 min', '15 min', '30 min'] as const).map((time) => (
                  <button
                    key={time}
                    onClick={() => update('dailyStudyTarget', time)}
                    className={`py-2 rounded-xl text-xs font-semibold ${preferences.dailyStudyTarget === time ? 'bg-[#7C6EE6] text-white' : 'bg-[#FAF8F5] text-[#4A4E69] border border-[#EAE6DF]'}`}
                  >
                    {time}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-3xl bg-white border border-[#EAE6DF] shadow-xs">
              <label className="text-xs font-semibold text-[#1E1F24] block mb-1">Spaced Repetition Algorithm</label>
              <p className="text-[11px] text-[#717582] mb-3">Choose and save your preferred study model.</p>
              <div className="space-y-2">
                {([
                  'SuperMemo SM-2 (Optimized)',
                  'Ebbinghaus Exponential Decay',
                  'Leitner Box System',
                ] as const).map((algorithm) => (
                  <button
                    key={algorithm}
                    onClick={() => update('spacedRepetitionAlgorithm', algorithm)}
                    className={`w-full p-3 rounded-2xl border text-left text-xs flex items-center justify-between ${preferences.spacedRepetitionAlgorithm === algorithm ? 'bg-[#ECE7F9]/40 border-[#7C6EE6] font-semibold text-[#1E1F24]' : 'bg-[#FAF8F5] border-[#EAE6DF] text-[#4A4E69]'}`}
                  >
                    <span>{algorithm}</span>
                    {preferences.spacedRepetitionAlgorithm === algorithm && <Check className="w-4 h-4 text-[#7C6EE6]" />}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-3xl bg-white border border-[#EAE6DF] shadow-xs space-y-4">
              {([
                ['memoryDecayAlerts', 'Memory Decay Alerts', 'Show alerts for concepts that are due for review.'],
                ['instantQuizExplanations', 'Instant Quiz Explanations', 'Show the explanation after each quiz answer.'],
              ] as const).map(([key, title, description]) => (
                <div key={key} className="flex items-center justify-between gap-3">
                  <div>
                    <h4 className="text-xs font-semibold text-[#1E1F24]">{title}</h4>
                    <p className="text-[10px] text-[#8A8F9E]">{description}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={preferences[key]}
                    aria-label={title}
                    onClick={() => update(key, !preferences[key])}
                    className={`w-11 h-6 rounded-full relative shrink-0 ${preferences[key] ? 'bg-[#7C6EE6]' : 'bg-[#EAE6DF]'}`}
                  >
                    <span className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${preferences[key] ? 'left-6' : 'left-1'}`} />
                  </button>
                </div>
              ))}
            </div>

            <button
              onClick={() => void save()}
              disabled={isSaving}
              className="w-full py-3.5 rounded-2xl bg-[#7C6EE6] hover:bg-[#6C5CE7] disabled:opacity-50 text-white text-xs font-semibold shadow-xs"
            >
              {isSaving ? 'Saving...' : 'Save Preferences'}
            </button>
          </>
        )}
      </div>
    </div>
  );
};
