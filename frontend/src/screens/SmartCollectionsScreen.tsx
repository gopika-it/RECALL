import React, { useEffect, useState } from 'react';
import { ChevronRight, Folder, Plus, Trash2 } from 'lucide-react';
import { TopBar } from '../components/Navigation/TopBar';
import { useLearning } from '../context/LearningContext';
import { libraryApi, LearningSubject } from '../services/libraryApi';
import { materialsApi } from '../services/materialsApi';
import { Resource } from '../types';

export const SmartCollectionsScreen: React.FC = () => {
  const { navigateTo, showToast } = useLearning();
  const [subjects, setSubjects] = useState<LearningSubject[]>([]);
  const [materials, setMaterials] = useState<Resource[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [library, allMaterials] = await Promise.all([libraryApi.list(), materialsApi.list()]);
      setSubjects(library.subjects);
      setMaterials(allMaterials);
      setSelectedId((current) => library.subjects.some((subject) => subject.id === current)
        ? current
        : library.subjects[0]?.id || '');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to load collections.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const createCollection = async () => {
    const name = window.prompt('Collection name');
    if (!name?.trim()) return;
    try {
      await libraryApi.createSubject(name.trim());
      showToast('Collection created');
      await load();
    } catch (requestError) {
      showToast(requestError instanceof Error ? requestError.message : 'Unable to create collection');
    }
  };

  const renameCollection = async (subject: LearningSubject) => {
    const name = window.prompt('Rename collection', subject.name);
    if (!name?.trim() || name.trim() === subject.name) return;
    try {
      await libraryApi.updateSubject(subject.id, name.trim());
      showToast('Collection renamed');
      await load();
    } catch (requestError) {
      showToast(requestError instanceof Error ? requestError.message : 'Unable to rename collection');
    }
  };

  const removeCollection = async (subject: LearningSubject) => {
    if (!window.confirm(`Remove "${subject.name}"? Its materials will remain in Learning Materials.`)) return;
    await libraryApi.removeCollection(subject.id);
    showToast('Collection removed; materials preserved');
    await load();
  };

  const mergeCollection = async (subject: LearningSubject) => {
    const choices = subjects.filter((item) => item.id !== subject.id);
    if (!choices.length) {
      showToast('Create another collection before merging.');
      return;
    }
    const name = window.prompt(`Merge "${subject.name}" into:\n${choices.map((item) => item.name).join('\n')}`);
    const target = choices.find((item) => item.name.toLowerCase() === name?.trim().toLowerCase());
    if (!target) return;
    await libraryApi.mergeCollections(subject.id, target.id);
    showToast('Collections merged');
    await load();
  };

  const selected = subjects.find((subject) => subject.id === selectedId);
  const collectionMaterials = materials.filter((material) => material.subjectId === selectedId);

  return (
    <div id="screen-smart-collections" className="min-h-screen pb-24 bg-[#FAF8F5] max-w-md mx-auto">
      <TopBar
        title="Smart Collections"
        subtitle="Organized automatically as your library grows"
        showBack
        rightAction={
          <button
            onClick={() => void createCollection()}
            aria-label="Create collection"
            className="w-9 h-9 rounded-full bg-[#7C6EE6] text-white flex items-center justify-center"
          >
            <Plus className="w-4 h-4" />
          </button>
        }
      />

      <div className="px-5 pt-4 space-y-4">
        {loading ? (
          <p className="py-10 text-center text-xs text-[#717582]">Loading collections...</p>
        ) : error ? (
          <div className="p-5 rounded-3xl bg-white border border-[#EAE6DF] text-center">
            <p className="text-xs text-red-700">{error}</p>
            <button onClick={() => void load()} className="mt-3 px-4 py-2 rounded-xl bg-[#ECE7F9] text-[#6C5CE7] text-xs font-semibold">Retry</button>
          </div>
        ) : subjects.length ? (
          <>
            <div className="space-y-2">
              {subjects.map((subject) => (
                <button
                  key={subject.id}
                  onClick={() => setSelectedId(subject.id)}
                  className={`w-full p-3.5 rounded-2xl border flex items-center justify-between text-left ${
                    selectedId === subject.id
                      ? 'bg-[#ECE7F9]/60 border-[#D8D0F0]'
                      : 'bg-white border-[#EAE6DF]'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span className="w-10 h-10 rounded-xl bg-white text-[#6C5CE7] border border-[#EAE6DF] flex items-center justify-center">
                      <Folder className="w-5 h-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-bold text-[#1E1F24] truncate">{subject.name}</span>
                      <span className="block text-[10px] text-[#717582] mt-0.5">
                        {subject.material_count || 0} materials
                      </span>
                    </span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#A0A4B0] shrink-0" />
                </button>
              ))}
            </div>

            {selected && (
              <section className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[#4A4E69]">{selected.name}</h2>
                  <div className="flex items-center gap-1">
                    <button onClick={() => void renameCollection(selected)} className="px-2 py-1.5 text-[10px] text-[#717582] rounded-lg hover:bg-white">Rename</button>
                    <button onClick={() => void mergeCollection(selected)} className="px-2 py-1.5 text-[10px] text-[#717582] rounded-lg hover:bg-white">Merge</button>
                    <button onClick={() => void removeCollection(selected)} aria-label={`Remove ${selected.name}`} className="p-1.5 text-[#A0A4B0] hover:text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
                {collectionMaterials.length ? (
                  collectionMaterials.map((material) => (
                    <button
                      key={material.id}
                      onClick={() => navigateTo('resource-detail', { resourceId: material.id })}
                      className="w-full p-3.5 rounded-2xl bg-white border border-[#EAE6DF] text-left"
                    >
                      <p className="text-xs font-bold text-[#1E1F24] truncate">{material.title}</p>
                      <p className="text-[10px] text-[#717582] mt-1 truncate">{material.originalFilename || 'Learning material'}</p>
                    </button>
                  ))
                ) : (
                  <div className="p-5 rounded-3xl bg-white border border-[#EAE6DF] text-center">
                    <p className="text-xs text-[#717582]">No materials in this collection yet.</p>
                  </div>
                )}
              </section>
            )}
          </>
        ) : (
          <div className="p-6 rounded-3xl bg-white border border-[#EAE6DF] text-center">
            <Folder className="w-8 h-8 mx-auto text-[#A0A4B0]" />
            <p className="mt-2 text-sm font-semibold text-[#1E1F24]">Smart Collections will appear automatically</p>
            <p className="text-[11px] text-[#717582] mt-1">Upload materials freely; RECALL organizes related subjects in the background.</p>
            <button onClick={() => navigateTo('capture')} className="mt-3 px-4 py-2 rounded-xl bg-[#ECE7F9] text-[#6C5CE7] text-xs font-semibold">Upload material</button>
          </div>
        )}
      </div>
    </div>
  );
};
