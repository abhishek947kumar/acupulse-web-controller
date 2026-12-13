import React, { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Calendar,
  ChevronRight,
  Clock,
  Download,
  Footprints,
  Search,
  X,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useApp } from '../context/AppContext';
import type { TherapySession } from '../types/acupulse';

export const TherapyHistoryScreen: React.FC = () => {
  const { history, loadHistory, isLoading } = useApp();
  const [query, setQuery] = useState('');
  const [selectedSession, setSelectedSession] = useState<TherapySession | null>(null);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const filtered = history.filter((s) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      (s.focus || '').toLowerCase().includes(q) ||
      (s.created_at || '').toLowerCase().includes(q)
    );
  });

  const formatDate = (iso?: string) => {
    if (!iso) return 'Recent Session';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString(undefined, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Analytics metrics
  const totalSessions = filtered.length;
  const totalMinutes = filtered.reduce((acc, s) => acc + (s.duration_minutes ?? 0), 0);
  const totalSteps = filtered.reduce((acc, s) => acc + (s.footstep_count ?? 0), 0);
  const avgIntensity =
    totalSessions > 0
      ? (filtered.reduce((acc, s) => acc + (s.avg_intensity ?? 0), 0) / totalSessions).toFixed(1)
      : '0.0';

  const recentForChart = [...filtered].slice(0, 7).reverse();
  const maxDuration = Math.max(20, ...recentForChart.map((s) => s.duration_minutes ?? 0));

  const handleExportCsv = () => {
    const header = ['Date', 'Focus', 'Duration (min)', 'Avg Intensity (1-10)', 'Steps', 'Status'];
    const rows = filtered.map((s) => [
      s.created_at || '',
      (s.focus || 'general').toUpperCase(),
      String(s.duration_minutes ?? 0),
      String(s.avg_intensity ?? 0),
      String(s.footstep_count ?? 0),
      s.status || 'completed',
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `acupulse-session-history-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell title="Session History">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#0B1C30]">
              Session History &amp; Analytics
            </h1>
            <p className="mt-1 text-sm text-[#3F484C]">
              Review your therapy trends, step activity, and export session reports.
            </p>
          </div>
          <button
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#005A71] hover:bg-[#0E7490] disabled:opacity-50 text-white font-semibold text-xs shadow-sm transition cursor-pointer shrink-0"
          >
            <Download className="w-4 h-4" />
            Export CSV Report
          </button>
        </div>

        {/* Summary KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-[#E5EEFF] p-4 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-bold text-[#6F787D]">
              <BarChart3 className="w-4 h-4 text-[#005A71]" />
              SESSIONS
            </div>
            <div className="mt-2 text-2xl font-bold text-[#0B1C30] tabular-nums">
              {totalSessions}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E5EEFF] p-4 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-bold text-[#6F787D]">
              <Clock className="w-4 h-4 text-[#005A71]" />
              THERAPY TIME
            </div>
            <div className="mt-2 text-2xl font-bold text-[#005A71] tabular-nums">
              {totalMinutes} <span className="text-sm font-medium">min</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E5EEFF] p-4 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-bold text-[#6F787D]">
              <Footprints className="w-4 h-4 text-[#006B5F]" />
              TOTAL STEPS
            </div>
            <div className="mt-2 text-2xl font-bold text-[#006B5F] tabular-nums">
              {totalSteps}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E5EEFF] p-4 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-bold text-[#6F787D]">
              <Activity className="w-4 h-4 text-[#005A71]" />
              AVG INTENSITY
            </div>
            <div className="mt-2 text-2xl font-bold text-[#0B1C30] tabular-nums">
              {avgIntensity} <span className="text-sm font-medium text-[#6F787D]">/ 10</span>
            </div>
          </div>
        </div>

        {/* Recent 7 Sessions Duration Bar Chart */}
        {recentForChart.length > 0 && (
          <div className="bg-white rounded-3xl border border-[#E5EEFF] p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-bold text-[#0B1C30]">
                  Recent Session Duration &amp; Steps (Last {recentForChart.length} Sessions)
                </h2>
                <p className="text-xs text-[#6F787D]">
                  Minutes per session with step count annotations
                </p>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-40 pt-4">
              {recentForChart.map((s) => {
                const mins = s.duration_minutes ?? 0;
                const heightPct = Math.max(12, Math.round((mins / maxDuration) * 100));
                const shortLabel = (s.focus || 'gen').slice(0, 5).toUpperCase();
                return (
                  <div key={s.id} className="flex flex-col items-center h-full justify-end gap-1.5">
                    <span className="text-[10px] font-bold text-[#006B5F]">
                      {s.footstep_count ?? 0}st
                    </span>
                    <div className="w-full max-w-[44px] bg-[#E5EEFF] rounded-t-xl flex-1 flex items-end overflow-hidden">
                      <div
                        className="w-full bg-[#005A71] rounded-t-xl transition-all"
                        style={{ height: `${heightPct}%` }}
                        title={`${mins} min • ${s.footstep_count ?? 0} steps`}
                      />
                    </div>
                    <div className="text-[10px] font-bold text-[#3F484C]">{mins}m</div>
                    <div className="text-[9px] text-[#6F787D] truncate max-w-full">
                      {shortLabel}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-[#6F787D] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by date or focus..."
            className="w-full pl-11 pr-4 py-3 rounded-full bg-white border border-[#E5EEFF] shadow-sm text-sm focus:outline-none focus:border-[#005A71]"
          />
        </div>

        {/* Session Cards */}
        <div className="space-y-4">
          {isLoading ? (
            <div className="text-center py-12 text-sm text-[#6F787D]">Loading sessions...</div>
          ) : filtered.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E5EEFF] p-10 text-center text-sm text-[#6F787D]">
              No sessions found. Start a therapy session to see your history.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filtered.map((session) => (
                <button
                  key={session.id}
                  onClick={() => setSelectedSession(session)}
                  className="text-left bg-white rounded-2xl border border-[#E5EEFF] hover:border-[#005A71] p-5 shadow-sm transition cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#6F787D] flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatDate(session.created_at)}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#E5EEFF] text-[#005A71] text-[11px] font-bold">
                      {session.duration_minutes ?? 0} MIN
                    </span>
                  </div>

                  <div className="mt-2 font-bold text-lg text-[#0B1C30]">
                    {(session.focus || 'GENERAL').toUpperCase().replaceAll('_', ' ')}
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#F8F9FF] flex items-center justify-between">
                    <div>
                      <div className="text-[10px] font-bold text-[#6F787D]">AVG INTENSITY</div>
                      <div className="text-sm font-bold text-[#0B1C30]">
                        Level {session.avg_intensity ?? 0}/10
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-bold text-[#6F787D]">STEPS TAKEN</div>
                      <div className="text-sm font-bold text-[#006B5F] flex items-center gap-1">
                        <Footprints className="w-3.5 h-3.5" />
                        {session.footstep_count ?? 0} Steps
                      </div>
                    </div>
                    <span className="text-xs font-bold text-[#005A71] inline-flex items-center">
                      DETAILS <ChevronRight className="w-4 h-4" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Session Detail Modal */}
      {selectedSession && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-lg text-[#0B1C30]">Session Details</h2>
              <button
                onClick={() => setSelectedSession(null)}
                className="p-1.5 rounded-full hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between py-2 border-b border-[#E5EEFF]">
                <span className="text-[#6F787D]">Focus</span>
                <span className="font-bold">
                  {(selectedSession.focus || 'General').toUpperCase().replaceAll('_', ' ')}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-[#E5EEFF]">
                <span className="text-[#6F787D]">Date</span>
                <span className="font-semibold">{formatDate(selectedSession.created_at)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-[#E5EEFF]">
                <span className="text-[#6F787D]">Duration</span>
                <span className="font-bold">{selectedSession.duration_minutes ?? 0} minutes</span>
              </div>
              <div className="flex justify-between py-2 border-b border-[#E5EEFF]">
                <span className="text-[#6F787D]">Avg Intensity</span>
                <span className="font-bold">Level {selectedSession.avg_intensity ?? 0} / 10</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-[#6F787D]">Steps Recorded</span>
                <span className="font-bold text-[#006B5F]">
                  {selectedSession.footstep_count ?? 0} steps
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
};
