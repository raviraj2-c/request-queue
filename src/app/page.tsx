import { RequestQueue } from "@/components/request-queue";

export default function Home() {
  return (
    <main className="min-h-screen w-full bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-4xl px-4 py-8">
        <h1 className="mb-6 text-2xl font-bold">Request queue</h1>
        <RequestQueue />
      </div>
    </main>
  );
}