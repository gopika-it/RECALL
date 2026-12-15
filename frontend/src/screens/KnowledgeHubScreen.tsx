import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, FileText, Folder, Pin, PinOff, Plus, Search, Trash2 } from 'lucide-react';
import { TopBar } from '../components/Navigation/TopBar';
import { useLearning } from '../context/LearningContext';
import { libraryApi, LearningSubject } from '../services/libraryApi';
import { materialsApi } from '../services/materialsApi';
import { Resource } from '../types';

export const KnowledgeHubScreen: React.FC = () => {
  const { navigateTo, showToast } = useLearning();
  const [subjects, setSubjects] = useState<LearningSubject[]>([]);
  const [materials, setMaterials] = useState<Resource[]>([]);
  const [recentMaterials, setRecentMaterials] = useState<Resource[]>([]);
  const [search, setSearch] = useState('');
  const [fileType, setFileType] = useState('all');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedTopic, setSelectedTopic] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [library, allMaterials] = await Promise.all([
        libraryApi.list(),
        materialsApi.list(),
      ]);
      setSubjects(library.subjects);
      setMaterials(allMaterials);
      setRecentMaterials(library.recentMaterials || []);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to load your library.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const visibleMaterials = useMemo(() => {
    const query = search.trim().toLowerCase();
    return materials.filter((material) => {
      const matchesSearch = !query
        || material.title.toLowerCase().includes(query)
        || (material.originalFilename || '').toLowerCase().includes(query)
        || (material as Resource & { subjectName?: string }).subjectName?.toLowerCase().includes(query)
        || (material as Resource & { topicName?: string }).topicName?.toLowerCase().includes(query);
      const type = String(material.fileType || material.type || '').toLowerCase();
      const matchesType = fileType === 'all'
        || (fileType === 'pdf' && type.includes('pdf'))
        || (fileType === 'image' && (type.includes('image') || type.includes('png') || type.includes('jpeg') || type.includes('webp')))
        || (fileType === 'notes' && (type.includes('text') || type.includes('notes') || type.includes('markdown')));
      const matchesSubject = !selectedSubject || (material as Resource & { subjectId?: string }).subjectId === selectedSubject;
      const matchesTopic = !selectedTopic || (material as Resource & { topicId?: string }).topicId === selectedTopic;
      return matchesSearch && matchesType && matchesSubject && matchesTopic;
    });
  }, [materials, search, fileType, selectedSubject, selectedTopic]);

  const createSubject = async () => {
    const name = window.prompt('Subject name');
    if (!name?.trim()) return;
    try {
      await libraryApi.createSubject(name.trim());
      showToast('Subject created');
      await load();
    } catch (requestError) {
      showToast(requestError instanceof Error ? requestError.message : 'Unable to create subject');
    }
  };

  const editSubject = async (subject: LearningSubject) => {
    const name = window.prompt('Edit subject name', subject.name);
    if (!name?.trim() || name.trim() === subject.name) return;
    await libraryApi.updateSubject(subject.id, name.trim());
    showToast('Subject updated');
    await load();
  };

  const removeSubject = async (subject: LearningSubject) => {
    if (!window.confirm(`Remove "${subject.name}"? Learning materials will remain in your library.`)) return;
    await libraryApi.removeCollection(subject.id);
    showToast('Collection removed; materials preserved');
    await load();
  };

  const mergeSubject = async (subject: LearningSubject) => {
    const choices = subjects.filter((item) => item.id !== subject.id);
    if (!choices.length) {
      showToast('Create another collection before merging.');
      return;
    }
    const targetName = window.prompt(`Merge "${subject.name}" into which collection?\n${choices.map((item) => item.name).join('\n')}`);
    if (!targetName?.trim()) return;
    const target = choices.find((item) => item.name.toLowerCase() === targetName.trim().toLowerCase());
    if (!target) {
      showToast('Collection not found.');
      return;
    }
    await libraryApi.mergeCollections(subject.id, target.id);
    showToast('Collections merged');
    await load();
  };

  const createTopic = async (subject: LearningSubject) => {
    const name = window.prompt(`Topic name in ${subject.name}`);
    if (!name?.trim()) return;
    await libraryApi.createTopic(subject.id, name.trim());
    showToast('Topic created');
    await load();
  };

  const editTopic = async (subjectId: string, topic: { id: string; name: string }) => {
    const name = window.prompt('Edit topic name', topic.name);
    if (!name?.trim() || name.trim() === topic.name) return;
    await libraryApi.updateTopic(topic.id, name.trim());
    showToast('Topic updated');
    await load();
  };

  const removeTopic = async (topic: { id: string; name: string }) => {
    if (!window.confirm(`Delete "${topic.name}"? Materials will be kept and moved to Unsorted.`)) return;
    await libraryApi.deleteTopic(topic.id);
    showToast('Topic deleted');
    await load();
  };

  const removeMaterial = async (material: Resource) => {
    if (!window.confirm(`Delete "${material.title}"? This cannot be undone.`)) return;
    await materialsApi.remove(material.id);
    showToast('Material deleted');
    await load();
  };

  const togglePin = async (material: Resource) => {
    await libraryApi.pinMaterial(material.id, !material.isPinned);
    showToast(material.isPinned ? 'Material unpinned' : 'Material pinned');
    await load();
  };

  const confirmClassification = async (material: Resource) => {
    const subjectName = window.prompt('Confirm subject collection', material.suggestedSubjectName || '');
    if (!subjectName?.trim()) return;
    const topicName = window.prompt('Confirm topic (optional)', material.suggestedTopicName || '') || undefined;
    await libraryApi.confirmClassification(material.id, subjectName.trim(), topicName?.trim());
    showToast('Smart collection confirmed');
    await load();
  };

  const topics = subjects.find((subject) => subject.id === selectedSubject)?.topics || [];

  return (
    <div id="screen-learning-library" className="min-h-screen pb-24 bg-[#FAF8F5] max-w-md mx-auto">
      <TopBar
        title="My Learning Library"
        subtitle="Capture, organize and understand"
        rightAction={
          <button
            onClick={() => navigateTo('smart-collections')}
            aria-label="Open Smart Collections"
            className="px-3 py-2 rounded-xl bg-[#ECE7F9] text-[#6C5CE7] text-[10px] font-bold flex items-center gap-1.5"
          >
            <Folder className="w-3.5 h-3.5" />
            Smart Collections
          </button>
        }
      />

      <div className="px-5 pt-4 space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[#8A8F9E] absolute left-3.5 top-3" />
          <input
            id="library-search-input"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search subject, topic or filename"
            className="w-full pl-10 pr-4 py-3 bg-white rounded-2xl border border-[#EAE6DF] text-xs focus:outline-none focus:ring-2 focus:ring-[#7C6EE6]/20"
          />
        </div>

        <div className="grid grid-cols-3 gap-2">
          <select value={fileType} onChange={(event) => setFileType(event.target.value)} aria-label="Filter file type"
            className="px-2 py-2.5 bg-white rounded-xl border border-[#EAE6DF] text-[11px] text-[#4A4E69]">
            <option value="all">All types</option>
            <option value="pdf">PDF</option>
            <option value="image">Images</option>
            <option value="notes">Notes</option>
          </select>
          <select value={selectedSubject} onChange={(event) => { setSelectedSubject(event.target.value); setSelectedTopic(''); }} aria-label="Filter subject"
            className="px-2 py-2.5 bg-white rounded-xl border border-[#EAE6DF] text-[11px] text-[#4A4E69]">
            <option value="">All subjects</option>
            {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
          </select>
          <select value={selectedTopic} onChange={(event) => setSelectedTopic(event.target.value)} aria-label="Filter topic" disabled={!topics.length}
            className="px-2 py-2.5 bg-white rounded-xl border border-[#EAE6DF] text-[11px] text-[#4A4E69] disabled:opacity-50">
            <option value="">All topics</option>
            {topics.map((topic) => <option key={topic.id} value={topic.id}>{topic.name}</option>)}
          </select>
        </div>

        {loading ? (
          <p className="py-10 text-center text-xs text-[#717582]">Loading your library...</p>
        ) : error ? (
          <div className="p-5 rounded-3xl bg-white border border-[#EAE6DF] text-center">
            <p className="text-xs text-red-700">{error}</p>
            <button onClick={() => void load()} className="mt-3 px-4 py-2 rounded-xl bg-[#ECE7F9] text-[#6C5CE7] text-xs font-semibold">Retry</button>
          </div>
        ) : (
          <>
            <button onClick={() => navigateTo('capture')}
              className="w-full p-4 rounded-3xl border border-dashed border-[#CFC7E8] bg-[#ECE7F9]/30 flex items-center justify-between text-left">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-white text-[#6C5CE7] flex items-center justify-center"><Plus className="w-5 h-5" /></div>
                <div>
                  <p className="text-sm font-bold text-[#1E1F24]">Add learning material</p>
                  <p className="text-[11px] text-[#717582]">PDF, image, document or notes</p>
                </div>
              </div>
              <ChevronDown className="w-4 h-4 -rotate-90 text-[#8A8F9E]" />
            </button>

            <section className="grid grid-cols-1 gap-3">
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#4A4E69] mb-2">Recently Added</h2>
                {recentMaterials.length ? (
                  <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                    {recentMaterials.slice(0, 6).map((material) => (
                      <button
                        key={material.id}
                        onClick={() => navigateTo('resource-detail', { resourceId: material.id })}
                        className="min-w-[210px] p-3 rounded-2xl bg-white border border-[#EAE6DF] text-left"
                      >
                        <p className="text-xs font-bold text-[#1E1F24] truncate">{material.title}</p>
                        <p className="text-[10px] text-[#717582] mt-1 truncate">{material.subjectName || 'Unsorted collection'}</p>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#717582]">Your newest materials will appear here.</p>
                )}
              </div>
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#4A4E69] mb-2">Continue Learning</h2>
                {recentMaterials.filter((item) => item.lastAccessedAt).length ? (
                  <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                    {recentMaterials.filter((item) => item.lastAccessedAt).slice(0, 6).map((material) => (
                      <button
                        key={material.id}
                        onClick={() => navigateTo('resource-detail', { resourceId: material.id })}
                        className="min-w-[210px] p-3 rounded-2xl bg-[#ECE7F9]/50 border border-[#E8E2F9] text-left"
                      >
                        <p className="text-xs font-bold text-[#1E1F24] truncate">{material.title}</p>
                        <p className="text-[10px] text-[#717582] mt-1">Continue studying</p>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#717582]">Open a material to keep it here.</p>
                )}
              </div>
            </section>

            <section>
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#4A4E69] mb-2">Learning Materials</h2>
              {visibleMaterials.length ? (
                <div className="space-y-2">
                  {visibleMaterials.map((material) => (
                    <div key={material.id} className="p-3.5 rounded-2xl bg-white border border-[#EAE6DF] flex items-center gap-3">
                      <button onClick={() => navigateTo('resource-detail', { resourceId: material.id })} className="flex items-center gap-3 min-w-0 flex-1 text-left">
                        <div className="w-10 h-10 rounded-xl bg-[#FAF8F5] text-[#7C6EE6] flex items-center justify-center shrink-0"><FileText className="w-5 h-5" /></div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#1E1F24] truncate">{material.title}</p>
                          <p className="text-[10px] text-[#717582] mt-0.5 truncate">{material.originalFilename || material.fileType || 'Learning material'}</p>
                        </div>
                      </button>
                      <div className="flex items-center">
                        {material.classificationStatus === 'needs_confirmation' && (
                          <button
                            onClick={() => void confirmClassification(material)}
                            className="px-2 py-1.5 text-[10px] font-semibold text-[#6C5CE7] rounded-lg hover:bg-[#ECE7F9]"
                          >
                            Confirm
                          </button>
                        )}
                        <button onClick={() => void togglePin(material)} aria-label={material.isPinned ? `Unpin ${material.title}` : `Pin ${material.title}`} className={`p-2 ${material.isPinned ? 'text-[#6C5CE7]' : 'text-[#A0A4B0] hover:text-[#6C5CE7]'}`}>
                          {material.isPinned ? <PinOff className="w-4 h-4" /> : <Pin className="w-4 h-4" />}
                        </button>
                        <button onClick={() => void removeMaterial(material)} aria-label={`Delete ${material.title}`} className="p-2 text-[#A0A4B0] hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-6 rounded-3xl bg-white border border-[#EAE6DF] text-center">
                  <FileText className="w-8 h-8 mx-auto text-[#A0A4B0]" />
                  <p className="mt-2 text-sm font-semibold text-[#1E1F24]">No materials here yet</p>
                  <p className="text-[11px] text-[#717582] mt-1">Upload a PDF, image or notes to begin.</p>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
};
