import React, { useEffect, useState } from 'react';
import { Activity, BookOpen, ClipboardCheck, FileText } from 'lucide-react';
import { TopBar } from '../components/Navigation/TopBar';
import { useLearning } from '../context/LearningContext';
import { dashboardApi, DashboardActivity } from '../services/dashboardApi';
import { progressApi } from '../services/progressApi';
import { preferencesApi } from '../services/preferencesApi';
import { RevisionItem } from '../types';

type ActivityRow = {
  id: string;
  title: string;
  date: string;
  icon: typeof Activity;
  onOpen: () => void;
};

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString();
}

export const NotificationsScreen: React.FC = () => {
  const { navigateTo } = useLearning();
  const [rows, setRows] = useState<ActivityRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);
    Promise.all([dashboardApi.get(), progressApi.revision(), preferencesApi.get()])
      .then(([dashboard, revision, preferences]) => {
        if (!active) return;
        const activityRows = dashboard.recentActivity.map((item: DashboardActivity): ActivityRow => ({
          id: item.id,
          title: item.title,
          date: item.createdAt,
          icon: item.type === 'material' ? FileText : item.type === 'quiz' ? ClipboardCheck : BookOpen,
          onOpen: () => {
            if (item.materialId) navigateTo('resource-detail', { resourceId: item.materialId });
            else if (item.conceptId) navigateTo('knowledge-card-detail', { conceptId: item.conceptId });
            else navigateTo('home');
          },
        }));
        const dueRows = preferences.memoryDecayAlerts ? revision.concepts.map((item: RevisionItem): ActivityRow => ({
          id: `due-${item.id}`,
          title: `${item.title} is due for review`,
          date: '',
          icon: BookOpen,
          onOpen: () => navigateTo('knowledge-card-detail', { conceptId: item.id }),
        })) : [];
        setRows([...dueRows, ...activityRows]);
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : 'Unable to load your learning activity.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [retryKey]);

  return (
    <div id="screen-notifications" className="min-h-screen pb-24 bg-[#FAF8F5] max-w-md mx-auto">
      <TopBar title="Learning Activity" subtitle="Recent activity and concepts due for review" showBack />
      <div className="px-5 pt-4 space-y-3">
        {isLoading ? (
          <p className="py-10 text-center text-xs text-[#717582]">Loading your learning activity...</p>
        ) : error ? (
          <div className="p-5 rounded-3xl bg-white border border-[#EAE6DF] text-center">
            <p role="alert" className="text-xs text-red-700">{error}</p>
            <button onClick={() => setRetryKey((key) => key + 1)} className="mt-3 text-xs font-semibold text-[#6C5CE7]">Retry</button>
          </div>
        ) : rows.length ? (
          rows.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={item.onOpen}
                className="w-full p-4 rounded-3xl border bg-white border-[#EAE6DF] text-left flex items-start gap-3 hover:border-[#7C6EE6]/50 transition-colors"
              >
                <div className="w-9 h-9 rounded-2xl bg-[#ECE7F9] text-[#6C5CE7] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <h4 className="text-xs font-semibold text-[#1E1F24] leading-snug">{item.title}</h4>
                  <span className="text-[10px] text-[#8A8F9E] block mt-1">{item.date ? formatDate(item.date) : 'Due for review'}</span>
                </div>
              </button>
            );
          })
        ) : (
          <div className="p-8 text-center bg-white rounded-3xl border border-[#EAE6DF]">
            <Activity className="w-8 h-8 text-[#A0A4B0] mx-auto mb-2" />
            <p className="text-xs text-[#717582]">Your recent learning activity will appear here.</p>
          </div>
        )}
      </div>
    </div>
  );
};
