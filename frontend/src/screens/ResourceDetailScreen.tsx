import React, { useEffect, useState } from 'react';
import { FileText, MessageSquare, HelpCircle, Trash2 } from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import { TopBar } from '../components/Navigation/TopBar';
import { materialsApi } from '../services/materialsApi';
import { Resource } from '../types';
import { getToken, API_URL } from '../services/api';
import { libraryApi, LearningSubject } from '../services/libraryApi';

type MaterialDetail = Resource & { conceptTitles?: string[] };

function formatUploadDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

export const ResourceDetailScreen: React.FC = () => {
  const { selectedResourceId, navigateTo } = useLearning();
  const [resource, setResource] = useState<MaterialDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);
  const [subjects, setSubjects] = useState<LearningSubject[]>([]);
  const [subjectId, setSubjectId] = useState('');
  const [topicId, setTopicId] = useState('');

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);
    materialsApi.get(selectedResourceId)
      .then((material) => {
        if (active) {
          setResource(material);
          setSubjectId(material.subjectId || '');
          setTopicId(material.topicId || '');
        }
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : 'Unable to load this material.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedResourceId, retryKey]);

  useEffect(() => {
    void libraryApi.list().then((library) => setSubjects(library.subjects)).catch(() => setSubjects([]));
  }, []);

  const openFile = async () => {
    if (!resource) return;
    try {
      const response = await fetch(`${API_URL}/materials/${resource.id}/file`, {
        headers: { Authorization: `Bearer ${getToken() || ''}` },
      });
      if (!response.ok) throw new Error('Unable to open this material.');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener,noreferrer');
      window.setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to open this material.');
    }
  };

  const generateSummary = async () => {
    if (!resource) return;
    setIsGeneratingSummary(true);
    setError(null);
    try {
      const result = await materialsApi.generateSummary(resource.id);
      setResource((current) => current ? { ...current, summary: result.summary } : current);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to generate an AI summary.');
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  const moveMaterial = async () => {
    if (!resource) return;
    try {
      await materialsApi.organize(resource.id, subjectId || null, topicId || null);
      setResource((current) => current ? { ...current, subjectId: subjectId || null, topicId: topicId || null } : current);
      setError(null);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to move this material.');
    }
  };

  const togglePin = async () => {
    if (!resource) return;
    try {
      await libraryApi.pinMaterial(resource.id, !resource.isPinned);
      setResource((current) => current ? { ...current, isPinned: !current.isPinned } : current);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to update pinned state.');
    }
  };

  const removeResource = async () => {
    if (!resource || !window.confirm(`Delete "${resource.title}"? This cannot be undone.`)) return;
    setIsDeleting(true);
    setError(null);
    try {
      await materialsApi.remove(resource.id);
      navigateTo('resources');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to delete this material.');
      setIsDeleting(false);
    }
  };

  return (
    <div id="screen-resource-detail" className="min-h-screen pb-24 bg-[#FAF8F5] max-w-md mx-auto">
      <TopBar title={resource?.title || 'Learning Material'} subtitle="Learning Material Detail" showBack />
      <div className="px-5 pt-4 space-y-4">
        {isLoading ? (
          <p className="py-10 text-center text-xs text-[#717582]">Loading material details...</p>
        ) : error && !resource ? (
          <div className="p-5 rounded-3xl bg-white border border-[#EAE6DF] text-center">
            <p role="alert" className="text-xs text-red-700">{error}</p>
            <button
              onClick={() => setRetryKey((current) => current + 1)}
              className="mt-3 py-2 px-4 rounded-xl bg-[#ECE7F9] text-[#6C5CE7] text-xs font-semibold"
            >
              Retry
            </button>
          </div>
        ) : resource ? (
          <>
            <div className="p-5 rounded-3xl bg-white border border-[#EAE6DF] shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-2xl bg-[#ECE7F9] text-[#7C6EE6] flex items-center justify-center shrink-0">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold font-display text-[#1E1F24] break-words">{resource.title}</h2>
                    <p className="text-xs text-[#717582] mt-0.5">
                      {resource.fileType || resource.type} · {formatUploadDate(resource.uploadDate)}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => void removeResource()}
                  disabled={isDeleting}
                  aria-label="Delete material"
                  className="p-2 rounded-xl text-[#8A8F9E] hover:text-red-600 hover:bg-red-50 disabled:opacity-50 shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[10px] font-semibold px-2 py-1 rounded-lg bg-[#ECE7F9] text-[#6C5CE7]">
                  {(resource.status || 'unknown').replace(/_/g, ' ')}
                </span>
                {resource.fileSize && <span className="text-[10px] text-[#717582]">{resource.fileSize}</span>}
              </div>
              {resource.summary && <p className="text-xs text-[#4A4E69] leading-relaxed mt-3">{resource.summary}</p>}
              {resource.status === 'failed' && resource.errorMessage && (
                <p className="text-xs text-red-700 mt-3">{resource.errorMessage}</p>
              )}
              {error && <p role="alert" className="text-xs text-red-700 mt-3">{error}</p>}

              <div className="grid grid-cols-2 gap-2 mt-4">
                <button
                  onClick={() => void openFile()}
                  className="py-2.5 rounded-xl bg-[#ECE7F9] text-[#6C5CE7] text-xs font-semibold"
                >
                  Open file
                </button>
                <button
                  onClick={() => void generateSummary()}
                  disabled={isGeneratingSummary}
                  className="py-2.5 rounded-xl bg-[#FAF8F5] border border-[#EAE6DF] text-[#4A4E69] text-xs font-semibold disabled:opacity-50"
                >
                  {isGeneratingSummary ? 'Generating...' : 'AI summary'}
                </button>
              </div>

              <div className="mt-4 p-3 rounded-2xl bg-[#FAF8F5] border border-[#EAE6DF] space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={subjectId}
                    onChange={(event) => { setSubjectId(event.target.value); setTopicId(''); }}
                    aria-label="Move to collection"
                    className="px-2 py-2 rounded-xl border border-[#EAE6DF] bg-white text-[11px]"
                  >
                    <option value="">Unsorted</option>
                    {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
                  </select>
                  <select
                    value={topicId}
                    onChange={(event) => setTopicId(event.target.value)}
                    aria-label="Move to topic"
                    disabled={!subjectId}
                    className="px-2 py-2 rounded-xl border border-[#EAE6DF] bg-white text-[11px] disabled:opacity-50"
                  >
                    <option value="">No topic</option>
                    {subjects.find((subject) => subject.id === subjectId)?.topics.map((topic) => (
                      <option key={topic.id} value={topic.id}>{topic.name}</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => void moveMaterial()} className="py-2 rounded-xl bg-white border border-[#EAE6DF] text-[11px] font-semibold text-[#6C5CE7]">
                    Move material
                  </button>
                  <button onClick={() => void togglePin()} className="py-2 rounded-xl bg-white border border-[#EAE6DF] text-[11px] font-semibold text-[#4A4E69]">
                    {resource.isPinned ? 'Unpin material' : 'Pin material'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-[#F2EFE9]">
                <div className="p-2.5 rounded-2xl bg-[#FAF8F5] text-center border border-[#EAE6DF]">
                  <span className="block text-xs font-bold text-[#1E1F24]">{resource.conceptCount}</span>
                  <span className="text-[10px] text-[#8A8F9E]">Concepts Linked</span>
                </div>
                <div className="p-2.5 rounded-2xl bg-[#FAF8F5] text-center border border-[#EAE6DF]">
                  <span className="block text-xs font-bold text-[#1E1F24]">{resource.chunkCount ?? 0}</span>
                  <span className="text-[10px] text-[#8A8F9E]">Content Sections</span>
                </div>
              </div>
            </div>

            {resource.status === 'completed' && (
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => navigateTo('ai-tutor', { resourceId: resource.id })}
                  className="p-3.5 rounded-2xl bg-white border border-[#EAE6DF] hover:border-[#7C6EE6] shadow-xs flex items-center justify-center gap-2 text-xs font-semibold text-[#6C5CE7] transition-all"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Ask AI Tutor</span>
                </button>
                <button
                  onClick={() => navigateTo('quiz-session', { resourceId: resource.id })}
                  className="p-3.5 rounded-2xl bg-[#7C6EE6] hover:bg-[#6C5CE7] text-white shadow-xs flex items-center justify-center gap-2 text-xs font-semibold transition-all"
                >
                  <HelpCircle className="w-4 h-4" />
                  <span>Practice Quiz</span>
                </button>
              </div>
            )}

            <div className="p-5 rounded-3xl bg-white border border-[#EAE6DF] shadow-xs">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#7C6EE6] font-display mb-3">
                Concepts in this Resource
              </h3>
              {resource.conceptTitles?.length ? (
                <div className="flex flex-wrap gap-2">
                  {resource.conceptTitles.map((concept, index) => (
                    <span
                      key={`${concept}-${index}`}
                      className="py-1.5 px-3 rounded-full bg-[#FAF8F5] border border-[#EAE6DF] text-xs font-medium text-[#2D3142]"
                    >
                      {concept}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#717582]">
                  {resource.status === 'completed' ? 'No concepts were extracted.' : 'Concepts will appear when processing is complete.'}
                </p>
              )}
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
};
