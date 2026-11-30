import { useState } from "react";
import CivicEarSidebar, { type NavTab } from "@/components/CivicEarSidebar";
import CivicEarHeader from "@/components/CivicEarHeader";
import CivicEarDashboardView from "@/components/CivicEarDashboardView";
import AcousticLabView from "@/components/AcousticLabView";
import InvestigationAgentView from "@/components/InvestigationAgentView";
import EvidenceGraphView from "@/components/EvidenceGraphView";
import AnalyticsView from "@/components/AnalyticsView";
import SettingsView from "@/components/SettingsView";
import IncidentDetailDialog from "@/components/IncidentDetailDialog";
import ReportPage from "@/pages/Report";
import CityMap from "@/components/CityMap";
import { Toaster } from "@/components/ui/sonner";
import { useHotspots, useReports } from "@/lib/civic";

const TAB_TITLES: Record<NavTab, string> = {
  dashboard: "AI-Powered Urban Sound Investigation Agent",
  "voice-report": "Urban Sound Voice Report",
  "acoustic-lab": "Acoustic analysis lab",
  investigation: "Investigation workspace",
  "evidence-graph": "Evidence graph",
  "city-command": "City Command Center",
  analytics: "City sound analytics",
  settings: "Workspace settings",
};

export default function CivicEarLayout() {
  const [activeTab, setActiveTab] = useState<NavTab>("dashboard");
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const reports = useReports({});
  const hotspots = useHotspots();

  const isDashboard = activeTab === "dashboard";
  const title = TAB_TITLES[activeTab];

  return (
    <div className="min-h-screen bg-[#060a13] text-slate-100 flex overflow-x-hidden selection:bg-cyan-500/30 selection:text-cyan-200">
      {/* LEFT SIDEBAR matching reference design */}
      <div className="hidden lg:block flex-shrink-0">
        <CivicEarSidebar
          activeTab={activeTab}
          onSelectTab={(tab) => {
            setActiveTab(tab);
          }}
          compact={!isDashboard}
        />
      </div>

      {/* MAIN COCKPIT VIEW */}
      <div className="flex-1 flex flex-col min-w-0 p-3 sm:p-5 lg:pl-3">
        {/* TOP HEADER */}
        <CivicEarHeader
          city="Bengaluru"
          weather="28°C"
          userName="V"
          title={title}
          isDashboard={isDashboard}
        />

        {/* ACTIVE MAIN CONTENT */}
        <main className="flex-1 py-3 pb-10">
          {activeTab === "dashboard" && (
            <CivicEarDashboardView
              onOpenReportModal={(id) => setSelectedReportId(id)}
              onNavigateTab={(tab) => setActiveTab(tab as NavTab)}
            />
          )}

          {activeTab === "voice-report" && (
            <div className="rounded-2xl border border-slate-800 bg-[#0d1527] p-6 shadow-2xl">
              <ReportPage />
            </div>
          )}

          {activeTab === "acoustic-lab" && <AcousticLabView />}

          {activeTab === "investigation" && <InvestigationAgentView />}

          {activeTab === "evidence-graph" && (
            <EvidenceGraphView
              onSelectReport={(id) => setSelectedReportId(id)}
            />
          )}

          {activeTab === "city-command" && (
            <div className="rounded-2xl border border-slate-800 bg-[#0d1527] p-4 shadow-2xl h-[720px]">
              <CityMap
                reports={reports.isError ? [] : (reports.data ?? [])}
                hotspots={hotspots.isError ? [] : (hotspots.data ?? [])}
                onSelect={(id) => setSelectedReportId(id)}
              />
            </div>
          )}

          {activeTab === "analytics" && <AnalyticsView />}

          {activeTab === "settings" && <SettingsView />}
        </main>
      </div>

      {/* Global Incident Detail Modal */}
      <IncidentDetailDialog
        reportId={selectedReportId}
        onClose={() => setSelectedReportId(null)}
        onSelectReport={(id) => setSelectedReportId(id)}
      />

      <Toaster richColors position="bottom-right" />
    </div>
  );
}
