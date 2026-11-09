import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Network } from 'lucide-react';
import { useLearning } from '../../context/LearningContext';
import { knowledgeApi } from '../../services/knowledgeApi';
import { Concept, GraphLink, GraphNode } from '../../types';

const VIEW_SIZE = 400;
const CENTER = VIEW_SIZE / 2;
const RADIUS = 145;

function layoutNodes(concepts: Concept[]): GraphNode[] {
  return concepts.map((concept, index) => {
    const angle = (2 * Math.PI * index) / Math.max(concepts.length, 1) - Math.PI / 2;
    return {
      id: concept.id,
      conceptId: concept.id,
      label: concept.title,
      category: concept.category || concept.topic || 'Concept',
      mastery: concept.mastery,
      x: concepts.length === 1 ? CENTER : CENTER + RADIUS * Math.cos(angle),
      y: concepts.length === 1 ? CENTER : CENTER + RADIUS * Math.sin(angle),
    };
  });
}

export const KnowledgeGraphView: React.FC = () => {
  const { navigateTo } = useLearning();
  const [concepts, setConcepts] = useState<Concept[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);
    knowledgeApi.listConcepts()
      .then((items) => {
        if (!active) return;
        setConcepts(items);
        setSelectedId((current) => items.some((item) => item.id === current) ? current : items[0]?.id || null);
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : 'Unable to load your knowledge graph.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [retryKey]);

  const nodes = useMemo(() => layoutNodes(concepts), [concepts]);
  const nodeById = useMemo(() => new Map(nodes.map((node) => [node.id, node])), [nodes]);
  const links = useMemo<GraphLink[]>(() => {
    const seen = new Set<string>();
    const result: GraphLink[] = [];
    for (const concept of concepts) {
      for (const relatedId of concept.relatedConceptIds) {
        if (!nodeById.has(relatedId)) continue;
        const key = [concept.id, relatedId].sort().join(':');
        if (seen.has(key)) continue;
        seen.add(key);
        result.push({ source: concept.id, target: relatedId, label: 'related' });
      }
    }
    return result;
  }, [concepts, nodeById]);

  const selectedNode = nodes.find((node) => node.id === selectedId) || null;

  if (isLoading) {
    return <p className="py-10 text-center text-xs text-[#717582]">Loading your knowledge graph...</p>;
  }

  if (error) {
    return (
      <div className="p-8 bg-white rounded-3xl border border-[#EAE6DF] text-center">
        <p role="alert" className="text-xs text-red-700">{error}</p>
        <button
          onClick={() => setRetryKey((current) => current + 1)}
          className="mt-3 py-2 px-4 rounded-xl bg-[#ECE7F9] text-[#6C5CE7] text-xs font-semibold"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!nodes.length) {
    return (
      <div className="p-8 bg-white rounded-3xl border border-[#EAE6DF] text-center">
        <Network className="w-8 h-8 text-[#A0A4B0] mx-auto mb-2" />
        <p className="text-sm font-semibold text-[#1E1F24]">Your graph is empty</p>
        <p className="text-xs text-[#717582] mt-1">
          Concepts and their connections will appear here after your material finishes processing.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="relative bg-white rounded-3xl border border-[#EAE6DF] shadow-[0_4px_20px_rgba(0,0,0,0.03)] p-4 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(#E8E2F9_1px,transparent_1px)] [background-size:16px_16px] opacity-40 pointer-events-none" />
        <div className="relative z-10 flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#7C6EE6]" />
            <span className="text-[11px] font-semibold text-[#1E1F24] uppercase tracking-wider">
              Your Concept Relationships
            </span>
          </div>
          <span className="text-[10px] text-[#8A8F9E]">{nodes.length} nodes · {links.length} links</span>
        </div>

        <div className="relative w-full h-[360px] flex items-center justify-center">
          <svg className="w-full h-full" viewBox={`0 0 ${VIEW_SIZE} ${VIEW_SIZE}`} role="img" aria-label="Knowledge graph">
            <g>
              {links.map((link) => {
                const source = nodeById.get(link.source);
                const target = nodeById.get(link.target);
                if (!source || !target) return null;
                const connected = selectedId === source.id || selectedId === target.id;
                return (
                  <line
                    key={`${link.source}-${link.target}`}
                    x1={source.x}
                    y1={source.y}
                    x2={target.x}
                    y2={target.y}
                    stroke={connected ? '#7C6EE6' : '#E0DBEC'}
                    strokeWidth={connected ? 2 : 1.2}
                    strokeDasharray={connected ? undefined : '3 3'}
                  />
                );
              })}
            </g>
            <g>
              {nodes.map((node) => {
                const isSelected = selectedId === node.id;
                const ringColor = node.mastery === null
                  ? '#A0A4B0'
                  : node.mastery >= 75
                    ? '#2ECC71'
                    : node.mastery < 40
                      ? '#E74C3C'
                      : '#7C6EE6';
                return (
                  <g
                    key={node.id}
                    onClick={() => setSelectedId(node.id)}
                    className="cursor-pointer"
                    role="button"
                    tabIndex={0}
                    aria-label={`Select ${node.label}`}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') setSelectedId(node.id);
                    }}
                  >
                    {isSelected && <circle cx={node.x} cy={node.y} r={25} fill="#ECE7F9" opacity={0.6} />}
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={18}
                      fill={isSelected ? '#7C6EE6' : '#FFFFFF'}
                      stroke={isSelected ? '#5844D1' : ringColor}
                      strokeWidth={isSelected ? 2.5 : 2}
                    />
                    <text
                      x={node.x}
                      y={node.y + 3}
                      textAnchor="middle"
                      className={`text-[9px] font-bold select-none pointer-events-none ${isSelected ? 'fill-white' : 'fill-[#1E1F24]'}`}
                    >
                      {node.mastery === null ? '—' : `${node.mastery}%`}
                    </text>
                    <text
                      x={node.x}
                      y={node.y + 29}
                      textAnchor="middle"
                      className={`text-[8px] font-medium select-none pointer-events-none ${isSelected ? 'fill-[#6C5CE7] font-bold' : 'fill-[#333745]'}`}
                    >
                      {node.label.length > 22 ? `${node.label.slice(0, 20)}…` : node.label}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>
        </div>
      </div>

      {selectedNode && (
        <div className="p-4 rounded-3xl bg-white border border-[#EAE6DF] shadow-xs">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="py-0.5 px-2 rounded-full bg-[#ECE7F9] text-[#6C5CE7] text-[10px] font-semibold">
                {selectedNode.category}
              </span>
              <p className="text-[10px] text-[#8A8F9E] mt-1">
                Mastery: {selectedNode.mastery === null ? 'Not measured' : `${selectedNode.mastery}%`}
              </p>
              <h3 className="text-base font-bold font-display text-[#1E1F24] tracking-tight mt-1">
                {selectedNode.label}
              </h3>
            </div>
            <button
              onClick={() => navigateTo('knowledge-card-detail', { conceptId: selectedNode.id })}
              className="py-2 px-3 rounded-xl bg-[#FAF8F5] hover:bg-[#ECE7F9] text-[#6C5CE7] text-xs font-semibold flex items-center gap-1.5 border border-[#EAE6DF] shrink-0"
            >
              Open Card
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-xs text-[#717582] mt-2 leading-relaxed">
            {concepts.find((concept) => concept.id === selectedNode.id)?.summary || 'No description is available.'}
          </p>
        </div>
      )}
    </div>
  );
};
