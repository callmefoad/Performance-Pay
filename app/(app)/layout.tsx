import { Sidebar } from "@/components/layout/sidebar";

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-screen">
      <div className="mx-auto flex min-h-screen w-full max-w-[1680px] flex-col md:flex-row">
        <Sidebar />
        <main className="flex-1 px-2 pb-4 pt-2 sm:px-4 sm:pb-8 sm:pt-4 md:px-7 md:py-7">
          <div className="min-h-[calc(100vh-1rem)] rounded-[24px] border border-white/70 bg-[linear-gradient(180deg,rgba(255,255,255,0.82),rgba(255,255,255,0.64))] p-2.5 shadow-[0_22px_60px_rgba(39,71,138,0.09)] backdrop-blur-xl sm:p-4 md:min-h-[calc(100vh-2rem)] md:rounded-[34px] md:p-7 md:shadow-[0_30px_90px_rgba(39,71,138,0.1)]">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
