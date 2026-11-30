import { Routes, Route } from "react-router-dom";
import AppShell from "@/components/AppShell";
import Dashboard from "@/pages/Dashboard";
import ReportPage from "@/pages/Report";
import AcousticLabView from "@/components/AcousticLabView";
import EvidenceGraphView from "@/components/EvidenceGraphView";
import CivicEarLayout from "@/components/CivicEarLayout";

// City Pulse Bengaluru — Futuristic Holographic Cockpit & Command Center
export default function App() {
  return (
    <Routes>
      {/* Primary Futuristic Holographic Acoustic Digital Twin UI matching reference design */}
      <Route path="/" element={<CivicEarLayout />} />
      <Route path="/dashboard" element={<CivicEarLayout />} />
      <Route path="/lab" element={<CivicEarLayout />} />
      <Route path="/evidence" element={<CivicEarLayout />} />

      {/* Classic routes */}
      <Route element={<AppShell />}>
        <Route path="/classic" element={<Dashboard />} />
        <Route path="/report" element={<ReportPage />} />
        <Route path="*" element={<CivicEarLayout />} />
      </Route>
    </Routes>
  );
}
