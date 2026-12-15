import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, FileText, Sparkles, Upload } from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import { TopBar } from '../components/Navigation/TopBar';
import { materialsApi } from '../services/materialsApi';
import { libraryApi, LearningSubject } from '../services/libraryApi';

const MAX_FILE_BYTES = 50 * 1024 * 1024;
const SUPPORTED_EXTENSIONS = new Set([
  '.pdf',
  '.txt',
  '.md',
  '.markdown',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
]);

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

function formatSize(bytes: number): string {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const UploadInputScreen: React.FC = () => {
  const { navigateTo, selectedCaptureMode } = useLearning();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [notesText, setNotesText] = useState('');
  const [activeTab, setActiveTab] = useState<'file' | 'notes'>(selectedCaptureMode);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [subjects, setSubjects] = useState<LearningSubject[]>([]);
  const [subjectId, setSubjectId] = useState('');
  const [topicId, setTopicId] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void libraryApi.list().then((library) => setSubjects(library.subjects)).catch(() => setSubjects([]));
  }, []);
  const selectedSubject = subjects.find((subject) => subject.id === subjectId);

  const chooseFile = (file?: File) => {
    if (!file) return;
    const extension = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
    if (!SUPPORTED_EXTENSIONS.has(extension)) {
      setSelectedFile(null);
      setError('Unsupported file type. Choose PDF, TXT, Markdown, PNG, JPG, or WEBP.');
      return;
    }
    if (file.size === 0) {
      setSelectedFile(null);
      setError('The selected file is empty.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setSelectedFile(null);
      setError('Files must be 50 MB or smaller.');
      return;
    }
    setError(null);
    setSelectedFile(file);
  };

  const handleSubmit = async () => {
    setError(null);
    if (activeTab === 'file' && !selectedFile) {
      setError('Choose a file before continuing.');
      return;
    }
    if (activeTab === 'notes' && !notesText.trim()) {
      setError('Enter some learning notes before continuing.');
      return;
    }
    if (activeTab === 'notes' && !title.trim()) {
      setError('Enter a title for these notes.');
      return;
    }

    setIsSubmitting(true);
    setUploadProgress(activeTab === 'file' ? 0 : null);
    try {
      const material =
        activeTab === 'file'
          ? await materialsApi.upload(selectedFile!, setUploadProgress, { subjectId: subjectId || undefined, topicId: topicId || undefined })
          : await materialsApi.uploadNotes(title.trim(), notesText.trim(), { subjectId: subjectId || undefined, topicId: topicId || undefined });
      navigateTo('processing', { resourceId: material.id });
    } catch (submitError) {
      setError(getErrorMessage(submitError));
      setIsSubmitting(false);
      setUploadProgress(null);
    }
  };

  return (
    <div id="screen-upload-input" className="min-h-screen pb-24 bg-[#FAF8F5] max-w-md mx-auto">
      <TopBar title="Select Material" subtitle="Choose a file or enter notes" showBack />

      <div className="px-5 pt-4">
        <div className="flex bg-white p-1 rounded-2xl border border-[#EAE6DF] mb-5 shadow-xs">
          <button
            onClick={() => setActiveTab('file')}
            className={`flex-1 py-2 text-xs font-semibold rounded-xl transition-all ${
              activeTab === 'file' ? 'bg-[#ECE7F9] text-[#6C5CE7]' : 'text-[#717582] hover:text-[#1E1F24]'
            }`}
          >
            Upload Material
          </button>
          <button
            onClick={() => setActiveTab('notes')}
            className={`flex-1 py-2 text-xs font-semibold rounded-xl transition-all ${
              activeTab === 'notes' ? 'bg-[#ECE7F9] text-[#6C5CE7]' : 'text-[#717582] hover:text-[#1E1F24]'
            }`}
          >
            Write / Paste Notes
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 mb-4">
          <select
            value={subjectId}
            onChange={(event) => { setSubjectId(event.target.value); setTopicId(''); }}
            aria-label="Subject"
            className="px-3 py-2.5 bg-white rounded-xl border border-[#EAE6DF] text-xs text-[#4A4E69]"
          >
            <option value="">Unsorted subject</option>
            {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
          </select>
          <select
            value={topicId}
            onChange={(event) => setTopicId(event.target.value)}
            aria-label="Topic"
            disabled={!selectedSubject}
            className="px-3 py-2.5 bg-white rounded-xl border border-[#EAE6DF] text-xs text-[#4A4E69] disabled:opacity-50"
          >
            <option value="">No topic</option>
            {selectedSubject?.topics.map((topic) => <option key={topic.id} value={topic.id}>{topic.name}</option>)}
          </select>
        </div>

        {activeTab === 'file' ? (
          <div>
            <input
              ref={fileInput}
              type="file"
              accept=".pdf,.txt,.md,.markdown,.png,.jpg,.jpeg,.webp"
              className="hidden"
              onChange={(event) => chooseFile(event.target.files?.[0])}
            />
            <div
              onClick={() => fileInput.current?.click()}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                chooseFile(event.dataTransfer.files[0]);
              }}
              className="border-2 border-dashed border-[#CFC7E8] bg-white rounded-3xl p-6 text-center cursor-pointer hover:border-[#7C6EE6] transition-colors shadow-xs"
            >
              <div className="w-12 h-12 rounded-2xl bg-[#ECE7F9] text-[#6C5CE7] flex items-center justify-center mx-auto mb-3">
                <Upload className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-[#1E1F24] font-display">
                Drop a file here, or tap to browse
              </h3>
              <p className="text-xs text-[#717582] mt-1">
                PDF, TXT, Markdown, PNG, JPG, or WEBP · Up to 50 MB
              </p>
              <span className="inline-block mt-3 py-1 px-3 rounded-full bg-[#FAF8F5] border border-[#EAE6DF] text-[11px] font-medium text-[#7C6EE6]">
                Browse Files
              </span>
            </div>
            {selectedFile && (
              <div className="mt-4 p-3.5 rounded-2xl border border-[#7C6EE6] bg-[#ECE7F9]/40 flex items-center gap-3">
                <FileText className="w-5 h-5 text-[#7C6EE6] shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#1E1F24] truncate">{selectedFile.name}</p>
                  <p className="text-[10px] text-[#717582]">{formatSize(selectedFile.size)}</p>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-3xl p-4 border border-[#EAE6DF] shadow-xs">
            <label htmlFor="notes-title" className="block text-xs font-medium text-[#4A4E69] mb-1.5">
              Topic or Lecture Name
            </label>
            <input
              id="notes-title"
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={200}
              placeholder="Enter a title for your notes"
              className="w-full p-2.5 bg-[#FAF8F5] rounded-xl border border-[#EAE6DF] text-xs text-[#1E1F24] focus:outline-none focus:ring-1 focus:ring-[#7C6EE6]"
            />
            <label htmlFor="notes-content" className="block text-xs font-medium text-[#4A4E69] mt-3 mb-1.5">
              Learning Notes
            </label>
            <textarea
              id="notes-content"
              rows={7}
              value={notesText}
              onChange={(event) => setNotesText(event.target.value)}
              placeholder="Enter definitions, formulas, summaries, or bullet points..."
              className="w-full p-3 bg-[#FAF8F5] rounded-xl border border-[#EAE6DF] text-xs text-[#1E1F24] focus:outline-none focus:ring-1 focus:ring-[#7C6EE6] placeholder-[#A0A4B0]"
            />
          </div>
        )}

        {error && (
          <div role="alert" className="mt-4 p-3 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        {isSubmitting && uploadProgress !== null && (
          <div className="mt-4" aria-live="polite">
            <div className="flex justify-between text-[11px] text-[#717582] mb-1.5">
              <span>Uploading file</span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="h-2 rounded-full bg-[#EAE6DF] overflow-hidden">
              <div
                className="h-full bg-[#7C6EE6] transition-all"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}

        <div className="mt-6">
          <button
            id="upload-process-btn"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="w-full py-3.5 px-5 rounded-2xl bg-[#7C6EE6] hover:bg-[#6C5CE7] active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed text-white font-medium text-sm shadow-[0_4px_16px_rgba(124,110,230,0.25)] flex items-center justify-center gap-2 transition-all"
          >
            <Sparkles className="w-4 h-4" />
            <span>{isSubmitting ? 'Saving material...' : 'Process & Add to Library'}</span>
            {!isSubmitting && <ArrowRight className="w-4 h-4 ml-1" />}
          </button>
        </div>
      </div>
    </div>
  );
};
