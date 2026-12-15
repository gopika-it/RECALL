import React, { useCallback, useEffect, useState } from 'react';
import { FileText, MessageSquare, HelpCircle, Trash2 } from 'lucide-react';
import { useLearning } from '../../context/LearningContext';
import { Resource } from '../../types';
import { materialsApi } from '../../services/materialsApi';

interface ResourcesViewProps {
  searchQuery?: string;
}

function formatUploadDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
}

function formatFileType(resource: Resource): string {
  const type = resource.fileType || resource.type;
  return type.replace(/^application\//, '').replace(/^image\//, '').replace(/^text\//, '').toUpperCase();
}

export const ResourcesView: React.FC<ResourcesViewProps> = ({ searchQuery = '' }) => {
  const { navigateTo } = useLearning();
  const [resources, setResources] = useState<Resource[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const loadResources = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      setResources(await materialsApi.list());
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to load learning materials.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadResources();
  }, [loadResources, reloadKey]);

  const removeResource = async (resource: Resource) => {
    if (!window.confirm(`Delete "${resource.title}"? This cannot be undone.`)) return;
    setDeletingId(resource.id);
    setDeleteError(null);
    try {
      await materialsApi.remove(resource.id);
      setResources((current) => current.filter((item) => item.id !== resource.id));
    } catch (requestError) {
      setDeleteError(requestError instanceof Error ? requestError.message : 'Unable to delete this material.');
    } finally {
      setDeletingId(null);
    }
  };

  const filtered = resources.filter((resource) => {
    const query = searchQuery.toLowerCase();
    return resource.title.toLowerCase().includes(query) || resource.summary.toLowerCase().includes(query);
  });

  if (isLoading) {
    return <p className="py-10 text-center text-xs text-[#717582]">Loading your learning materials...</p>;
  }

  if (error) {
    return (
      <div className="p-5 rounded-3xl bg-white border border-[#EAE6DF] text-center">
        <p role="alert" className="text-xs text-red-700">{error}</p>
        <button
          onClick={() => setReloadKey((current) => current + 1)}
          className="mt-3 py-2 px-4 rounded-xl bg-[#ECE7F9] text-[#6C5CE7] text-xs font-semibold"
        >
          Retry
        </button>
      </div>
    );
  }

  if (resources.length === 0) {
    return (
      <div className="p-6 rounded-3xl bg-white border border-[#EAE6DF] text-center">
        <FileText className="w-8 h-8 mx-auto text-[#A0A4B0]" />
        <p className="mt-3 text-sm font-semibold text-[#1E1F24]">No learning materials yet</p>
        <p className="mt-1 text-xs text-[#717582]">Capture a file or add notes to get started.</p>
      </div>
    );
  }

  if (filtered.length === 0) {
    return <p className="py-8 text-center text-xs text-[#717582]">No materials match your search.</p>;
  }

  return (
    <div className="space-y-3.5">
      {deleteError && (
        <p role="alert" className="p-3 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700">
          {deleteError}
        </p>
      )}
      {filtered.map((resource) => (
        <div
          key={resource.id}
          id={`resource-card-${resource.id}`}
          className="p-5 rounded-3xl bg-white border border-[#EAE6DF] shadow-[0_4px_20px_rgba(0,0,0,0.03)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-[#ECE7F9] text-[#7C6EE6] flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold font-display text-[#1E1F24] tracking-tight break-words">
                  {resource.title}
                </h3>
                <p className="text-[11px] text-[#717582] mt-0.5">
                  {formatFileType(resource)} · Added {formatUploadDate(resource.uploadDate)}
                </p>
              </div>
            </div>
            <button
              onClick={() => void removeResource(resource)}
              disabled={deletingId === resource.id}
              aria-label={`Delete ${resource.title}`}
              className="p-2 rounded-xl text-[#8A8F9E] hover:text-red-600 hover:bg-red-50 disabled:opacity-50 shrink-0"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 mt-3">
            <span className={`text-[10px] font-semibold px-2 py-1 rounded-lg border ${
              resource.status === 'completed'
                ? 'text-green-700 bg-green-50 border-green-100'
                : resource.status === 'failed'
                ? 'text-red-700 bg-red-50 border-red-100'
                : 'text-[#6C5CE7] bg-[#ECE7F9] border-[#E8E2F9]'
            }`}>
              {(resource.status || 'unknown').replace(/_/g, ' ')}
            </span>
            {resource.fileSize && (
              <span className="text-[10px] font-medium text-[#8A8F9E] bg-[#FAF8F5] px-2 py-1 rounded-lg border border-[#EAE6DF]">
                {resource.fileSize}
              </span>
            )}
            <span className="text-[10px] text-[#717582]">
              {resource.conceptCount} concepts · {resource.chunkCount || 0} sections
            </span>
          </div>

          {resource.summary && (
            <p className="text-xs text-[#717582] mt-3 line-clamp-2 leading-relaxed">{resource.summary}</p>
          )}
          {resource.status === 'failed' && resource.errorMessage && (
            <p className="text-xs text-red-700 mt-2">{resource.errorMessage}</p>
          )}

          <div className="grid grid-cols-3 gap-1.5 mt-4 pt-3 border-t border-[#F2EFE9]">
            <button
              id={`res-open-${resource.id}`}
              onClick={() => navigateTo('resource-detail', { resourceId: resource.id })}
              className="py-2 px-1 text-center rounded-xl bg-[#FAF8F5] hover:bg-[#ECE7F9] text-[#1E1F24] hover:text-[#6C5CE7] text-[11px] font-semibold border border-[#EAE6DF] transition-colors"
            >
              Open
            </button>
            <button
              id={`res-ask-ai-${resource.id}`}
              onClick={() => navigateTo('ai-tutor', { resourceId: resource.id })}
              disabled={resource.status !== 'completed'}
              title={resource.status === 'completed' ? undefined : 'Available after processing completes'}
              className="py-2 px-1 text-center rounded-xl bg-[#FAF8F5] hover:bg-[#ECE7F9] text-[#6C5CE7] text-[11px] font-semibold border border-[#EAE6DF] transition-colors flex items-center justify-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <MessageSquare className="w-3 h-3" />
              <span>Ask AI</span>
            </button>
            <button
              id={`res-take-quiz-${resource.id}`}
              onClick={() => navigateTo('quiz-session', { resourceId: resource.id })}
              disabled={resource.status !== 'completed'}
              title={resource.status === 'completed' ? undefined : 'Available after processing completes'}
              className="py-2 px-1 text-center rounded-xl bg-[#7C6EE6] hover:bg-[#6C5CE7] text-white text-[11px] font-semibold transition-colors flex items-center justify-center gap-1 shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <HelpCircle className="w-3 h-3" />
              <span>Quiz</span>
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};
