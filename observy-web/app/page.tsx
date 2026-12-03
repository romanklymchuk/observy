import GuestsCollection from "@/components/GuestsCollection";
import { getMoments } from "@/lib/api";
import Timeline from "@/components/Timeline";


export default async function Home() {
  const moments = await getMoments();

  return (
    <main
      className="min-h-screen"
      style={{
        background: "var(--background)",
        color: "var(--foreground)",
      }}
    >
      <div className="mx-auto max-w-xl px-6 py-10">

        <header className="mb-10 flex items-start justify-between">
          <div>
            <h1 className="text-5xl font-bold tracking-tight">
              Observy
            </h1>

            <p
              className="mt-2 text-lg"
              style={{ color: "var(--muted)" }}
            >
              Nature Journal
            </p>
          </div>

          <div
            className="rounded-full border px-4 py-2 text-sm"
            style={{
              background: "var(--card)",
              borderColor: "var(--border)",
              color: "var(--muted)",
            }}
          >
            Today
          </div>
        </header>

        <Timeline moments={moments} />
           <GuestsCollection moments={moments} />
      </div>
    </main>
  );
}