import { Outlet } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import AppHeader from "@/components/AppHeader";

export default function AppShell() {
  return (
    <div className="city-backdrop min-h-screen">
      <AppHeader />
      <main className="mx-auto max-w-[1500px] px-4 pb-16 pt-6 sm:px-6">
        <Outlet />
      </main>
      <Toaster richColors position="bottom-right" />
    </div>
  );
}
