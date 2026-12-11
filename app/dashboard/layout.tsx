import Sidebar from "@/components/Sidebar";
import TopNav from "@/components/TopNav";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-obsidian text-warm flex flex-col selection:bg-ember selection:text-warm">
      <TopNav />
      <div className="flex flex-1 w-full">
        <Sidebar />
        <main className="flex-1 lg:pl-60 w-full min-h-screen">
          <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
