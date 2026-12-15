import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, LoaderCircle, Sparkles } from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import { ProcessingStatus } from '../types';
import { materialsApi } from '../services/materialsApi';
import { TopBar } from '../components/Navigation/TopBar';

const stages = [
  { key: 'uploaded', label: 'Uploaded' },
  { key: 'processing', label: 'Starting processing' },
  { key: 'extracting', label: 'Extracting content' },
  { key: 'chunking', label: 'Preparing material' },
  { key: 'embedding', label: 'Indexing content' },
  { key: 'generating_knowledge', label: 'Generating knowledge' },
  { key: 'completed', label: 'Ready' },
];

export const ProcessingScreen: React.FC = () => {
  const { selectedResourceId, navigateTo } = useLearning();
  const [status, setStatus] = useState<ProcessingStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [retryKey, setRetryKey] = useState(0);
  const [isRetrying, setIsRetrying] = useState(false);
  const [retryError, setRetryError] = useState<string | null>(null);

  const retryProcessing = async () => {
    if (!selectedResourceId || isRetrying) return;
    setIsRetrying(true);
    setRetryError(null);
    try {
      await materialsApi.retry(selectedResourceId);
      setStatus(null);
      setRetryKey((current) => current + 1);
    } catch (requestError) {
      setRetryError(requestError instanceof Error ? requestError.message : 'Unable to restart processing.');
    } finally {
      setIsRetrying(false);
    }
  };

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const poll = async () => {
      try {
        const result = await materialsApi.status(selectedResourceId);
        if (!active) return;
        setStatus(result);
        setError(null);
        setIsLoading(false);
        if (result.status !== 'completed' && result.status !== 'failed') {
          timer = setTimeout(poll, 1800);
        }
      } catch (requestError) {
        if (!active) return;
        setError(requestError instanceof Error ? requestError.message : 'Unable to load processing status.');
        setIsLoading(false);
      }
    };

    if (!selectedResourceId) {
      setError('No material was selected for processing.');
      setIsLoading(false);
    } else {
      setStatus(null);
      setError(null);
      setIsLoading(true);
      void poll();
    }

    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [selectedResourceId, retryKey]);

  const isComplete = status?.status === 'completed';
  const isFailed = status?.status === 'failed';
  const currentStage = stages.findIndex((stage) => stage.key === status?.status);
  const stageIndex = currentStage < 0 ? 0 : currentStage;

  return (
    <div id="screen-processing" className="min-h-screen bg-[#FAF8F5] max-w-md mx-auto">
      <TopBar title="Processing Material" subtitle="Preparing your learning workspace" showBack />
      <div className="px-6 py-6 flex flex-col justify-between min-h-[calc(100dvh-64px)]">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 shrink-0">
          <span className={`w-2 h-2 rounded-full ${isFailed ? 'bg-red-500' : 'bg-[#7C6EE6]'}`} />
          <span className="text-xs font-semibold tracking-wider font-display uppercase text-[#7C6EE6]">
            RECALL Processing
          </span>
          </div>
        </div>
        <span className="text-[11px] text-[#8A8F9E] font-medium truncate">
          {status?.filename || status?.title || 'Learning material'}
        </span>
      </div>

      <div className="my-auto py-6">
        {error ? (
          <div className="flex flex-col items-center text-center">
            <h2 className="text-xl font-bold font-display text-[#1E1F24]">Could not load processing status</h2>
            <p role="alert" className="text-xs text-red-700 mt-2 max-w-[280px]">{error}</p>
            <button
              onClick={() => setRetryKey((current) => current + 1)}
              className="mt-5 py-2.5 px-4 rounded-xl bg-[#ECE7F9] text-[#6C5CE7] text-xs font-semibold"
            >
              Retry status check
            </button>
          </div>
        ) : isFailed ? (
          <div className="flex flex-col items-center text-center">
            <div className="w-16 h-16 rounded-3xl bg-red-50 text-red-600 flex items-center justify-center mb-4 border border-red-100">
              <span className="text-2xl font-bold">!</span>
            </div>
            <h2 className="text-xl font-bold font-display text-[#1E1F24]">Processing failed</h2>
            <p role="alert" className="text-xs text-[#717582] mt-2 max-w-[280px]">
              {status.errorMessage || 'The material could not be processed.'}
            </p>
            <p className="text-[11px] text-[#8A8F9E] mt-3">
              Retry processing after checking the cause above.
            </p>
            {retryError && <p role="alert" className="text-xs text-red-700 mt-3">{retryError}</p>}
          </div>
        ) : isComplete ? (
          <div className="flex flex-col items-center text-center animate-in fade-in zoom-in-95 duration-300">
            <div className="w-16 h-16 rounded-3xl bg-[#ECE7F9] text-[#7C6EE6] flex items-center justify-center mb-4 shadow-sm border border-[#E8E2F9]">
              <Check className="w-8 h-8 stroke-[2.5]" />
            </div>
            <h2 className="text-2xl font-bold font-display text-[#1E1F24] tracking-tight">
              Your learning material is ready.
            </h2>
            <p className="text-xs text-[#717582] mt-1 mb-6">{status.title}</p>
            <div className="w-full bg-white rounded-3xl p-4 border border-[#EAE6DF] shadow-xs text-left">
              <span className="text-[10px] font-bold text-[#8A8F9E] uppercase tracking-wider block mb-2.5">
                Extracted concepts
              </span>
              {status.conceptTitles.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {status.conceptTitles.map((concept, index) => (
                    <span
                      key={`${concept}-${index}`}
                      className="py-1 px-3 rounded-full bg-[#FAF8F5] border border-[#EAE6DF] text-xs font-medium text-[#2D3142]"
                    >
                      {concept}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#717582]">No concepts were extracted from this material.</p>
              )}
              <p className="text-[11px] text-[#8A8F9E] mt-3">
                {status.chunkCount} content sections · {status.conceptCount} concepts
              </p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center text-center">
            <div className="relative w-24 h-24 mb-6 flex items-center justify-center">
              <div className="absolute inset-0 rounded-full bg-[#ECE7F9] animate-ping opacity-60" />
              <div className="relative w-20 h-20 rounded-3xl bg-white border border-[#EAE6DF] shadow-md flex items-center justify-center text-[#7C6EE6]">
                {isLoading ? <LoaderCircle className="w-8 h-8 animate-spin" /> : <Sparkles className="w-8 h-8 animate-pulse" />}
              </div>
            </div>
            <h2 className="text-xl font-bold font-display text-[#1E1F24] tracking-tight">
              Processing your material
            </h2>
            <p className="text-xs text-[#717582] mt-1 mb-8 max-w-[260px]">
              The current state is updated by the RECALL processing service.
            </p>
            <div className="w-full max-w-[280px] space-y-3 text-left">
              {stages.map((stage, index) => {
                const done = index < stageIndex;
                const current = index === stageIndex;
                return (
                  <div
                    key={stage.key}
                    className={`flex items-center gap-3 py-1.5 px-3 rounded-2xl transition-all ${
                      current ? 'bg-[#ECE7F9] text-[#6C5CE7] font-semibold' : done ? 'text-[#2ECC71] font-medium' : 'text-[#A0A4B0]'
                    }`}
                  >
                    {done ? (
                      <div className="w-5 h-5 rounded-full bg-[#2ECC71]/15 text-[#2ECC71] flex items-center justify-center shrink-0">
                        <Check className="w-3.5 h-3.5 stroke-[2.6]" />
                      </div>
                    ) : current ? (
                      <div className="w-5 h-5 rounded-full bg-[#7C6EE6] text-white flex items-center justify-center shrink-0">
                        <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                      </div>
                    ) : (
                      <div className="w-5 h-5 rounded-full border border-[#D5CFE8] shrink-0" />
                    )}
                    <span className="text-xs">{stage.label}</span>
                  </div>
                );
              })}
            </div>
            {status?.status && (
              <p aria-live="polite" className="text-[11px] text-[#8A8F9E] mt-4">
                Current status: {status.status.replace(/_/g, ' ')}
              </p>
            )}
          </div>
        )}
      </div>

      <div>
        {isComplete && (
          <button
            id="processing-explore-knowledge-btn"
            onClick={() => navigateTo('resource-detail', { resourceId: selectedResourceId })}
            className="w-full py-4 px-6 rounded-2xl bg-[#7C6EE6] hover:bg-[#6C5CE7] active:scale-[0.99] text-white font-medium text-sm shadow-[0_4px_20px_rgba(124,110,230,0.25)] flex items-center justify-center gap-2 transition-all"
          >
            <span>View Material</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
        {isFailed && (
          <div className="space-y-2">
            <button
              onClick={() => void retryProcessing()}
              disabled={isRetrying}
              className="w-full py-3.5 px-5 rounded-2xl bg-[#7C6EE6] hover:bg-[#6C5CE7] disabled:opacity-50 text-white font-medium text-sm"
            >
              {isRetrying ? 'Restarting...' : 'Retry Processing'}
            </button>
            <button
              onClick={() => navigateTo('resources')}
              className="w-full py-3 px-5 rounded-2xl bg-white border border-[#EAE6DF] text-[#4A4E69] font-medium text-sm"
            >
              View Materials
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
