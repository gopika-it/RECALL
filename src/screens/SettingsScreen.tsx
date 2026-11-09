import React, { useState } from 'react';
import { Download, FileCode, HardDrive } from 'lucide-react';
import { TopBar } from '../components/Navigation/TopBar';
import { useLearning } from '../context/LearningContext';
import { knowledgeApi } from '../services/knowledgeApi';

function downloadFile(filename: string, content: string, mimeType: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mimeType }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

export const SettingsScreen: React.FC = () => {
  const { showToast } = useLearning();
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const exportKnowledge = async (format: 'markdown' | 'json') => {
    setExporting(true);
    setError(null);
    try {
      const concepts = await knowledgeApi.listConcepts();
      if (format === 'markdown') {
        const markdown = concepts.map((concept) => [
          `# ${concept.title}`,
          '',
          `**Topic:** ${concept.topic || 'Not specified'}`,
          '',
          concept.summary,
          '',
          ...(concept.keyPoints.length ? ['## Key points', ...concept.keyPoints.map((point) => `- ${point}`), ''] : []),
          ...(concept.simpleExample ? [`**Example:** ${concept.simpleExample}`] : []),
        ].join('\n')).join('\n---\n\n');
        downloadFile('recall-knowledge.md', markdown, 'text/markdown;charset=utf-8');
      } else {
        const nodes = concepts.map(({ id, title, topic, summary, mastery }) => ({
          id,
          title,
          topic,
          summary,
          mastery,
        }));
        const conceptIds = new Set(nodes.map((node) => node.id));
        const links = concepts.flatMap((concept) =>
          concept.relatedConceptIds
            .filter((relatedId) => conceptIds.has(relatedId))
            .map((relatedId) => ({ source: concept.id, target: relatedId }))
        );
        downloadFile('recall-knowledge-graph.json', JSON.stringify({ nodes, links }, null, 2), 'application/json');
      }
      showToast(`Exported ${concepts.length} concepts.`);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to export your knowledge.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div id="screen-settings" className="min-h-screen pb-24 bg-[#FAF8F5] max-w-md mx-auto">
      <TopBar title="Settings" subtitle="Export and account information" showBack />
      <div className="px-5 pt-4 space-y-4">
        {error && <p role="alert" className="p-3 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700">{error}</p>}

        <div className="p-4 rounded-3xl bg-white border border-[#EAE6DF] shadow-xs space-y-3">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#8A8F9E] block">Export your data</span>
          <div className="flex items-center justify-between gap-3">
            <div>
              <h4 className="text-xs font-semibold text-[#1E1F24]">Knowledge Cards</h4>
              <p className="text-[10px] text-[#8A8F9E]">Download your cards and summaries as Markdown.</p>
            </div>
            <button
              onClick={() => void exportKnowledge('markdown')}
              disabled={exporting}
              className="py-1.5 px-3 rounded-xl bg-[#FAF8F5] hover:bg-[#ECE7F9] border border-[#EAE6DF] text-xs font-semibold text-[#6C5CE7] flex items-center gap-1.5 disabled:opacity-50"
            >
              <Download className="w-3 h-3" /><span>.MD</span>
            </button>
          </div>
          <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#F2EFE9]">
            <div>
              <h4 className="text-xs font-semibold text-[#1E1F24]">Knowledge Graph</h4>
              <p className="text-[10px] text-[#8A8F9E]">Download your concepts and relationships as JSON.</p>
            </div>
            <button
              onClick={() => void exportKnowledge('json')}
              disabled={exporting}
              className="py-1.5 px-3 rounded-xl bg-[#FAF8F5] hover:bg-[#ECE7F9] border border-[#EAE6DF] text-xs font-semibold text-[#6C5CE7] flex items-center gap-1.5 disabled:opacity-50"
            >
              <FileCode className="w-3 h-3" /><span>.JSON</span>
            </button>
          </div>
          {exporting && <p className="text-[10px] text-[#717582]">Preparing your export...</p>}
        </div>

        <div className="p-4 rounded-3xl bg-white border border-[#EAE6DF] shadow-xs">
          <div className="flex items-center gap-2.5">
            <HardDrive className="w-4 h-4 text-[#7C6EE6]" />
            <div>
              <h4 className="text-xs font-semibold text-[#1E1F24]">Offline storage</h4>
              <p className="text-[10px] text-[#8A8F9E]">Offline caching is not enabled for this application.</p>
            </div>
          </div>
        </div>

        <div className="p-4 rounded-3xl bg-white border border-[#EAE6DF] shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#8A8F9E] block mb-2">Account data</span>
          <p className="text-xs text-[#4A4E69] leading-relaxed">
            Your learning materials and knowledge are loaded from your authenticated account.
          </p>
        </div>
      </div>
    </div>
  );
};
