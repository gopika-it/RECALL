import React, { useEffect, useState } from 'react';
import { CalendarDays, ChartNoAxesCombined, ArrowRight, RotateCcw } from 'lucide-react';
import { TopBar } from '../components/Navigation/TopBar';
import { useLearning } from '../context/LearningContext';
import { progressApi } from '../services/progressApi';

export const RevisionHubScreen: React.FC = () => {
  const { navigateTo } = useLearning();
  const [count, setCount] = useState(0);
  const [minutes, setMinutes] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    progressApi.revision()
      .then((result) => {
        if (!active) return;
        setCount(result.count);
        setMinutes(result.estimatedMinutes);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  return (
    <div id="screen-revision" className="min-h-screen pb-24 bg-[#FAF8F5] max-w-md mx-auto">
      <TopBar title="Revision" subtitle="Schedules and focused recall" />
      <div className="px-5 pt-4 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div className="p-4 rounded-3xl bg-white border border-[#EAE6DF]">
            <CalendarDays className="w-4 h-4 text-[#7C6EE6] mb-2" />
            <p className="text-xl font-bold text-[#1E1F24]">{loading ? '—' : count}</p>
            <p className="text-[10px] text-[#717582]">Upcoming revisions</p>
          </div>
          <div className="p-4 rounded-3xl bg-white border border-[#EAE6DF]">
            <ChartNoAxesCombined className="w-4 h-4 text-[#7C6EE6] mb-2" />
            <p className="text-xl font-bold text-[#1E1F24]">{loading ? '—' : minutes}</p>
            <p className="text-[10px] text-[#717582]">Estimated minutes</p>
          </div>
        </div>

        <button
          onClick={() => navigateTo('focused-revision')}
          className="w-full p-5 rounded-3xl bg-white border border-[#EAE6DF] shadow-xs flex items-center justify-between text-left"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#ECE7F9] text-[#6C5CE7] flex items-center justify-center">
              <RotateCcw className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#1E1F24]">Focused Revision</h2>
              <p className="text-xs text-[#717582] mt-1">Review weak topics and quiz mistakes.</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#8A8F9E]" />
        </button>

        <button
          onClick={() => navigateTo('revision-session')}
          className="w-full p-4 rounded-3xl border border-dashed border-[#CFC7E8] bg-[#ECE7F9]/30 flex items-center justify-between text-left"
        >
          <div>
            <p className="text-sm font-bold text-[#1E1F24]">Start Revision Session</p>
            <p className="text-[11px] text-[#717582] mt-1">Work through items due for review.</p>
          </div>
          <ArrowRight className="w-4 h-4 text-[#7C6EE6]" />
        </button>
      </div>
    </div>
  );
};
