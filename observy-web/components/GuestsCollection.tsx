import { Moment } from "@/types/moment";

type Props = {
  moments: Moment[];
};

type Guest = {
  species: string;
  visits: number;
  confidence: number | null;
};

function buildGuests(moments: Moment[]): Guest[] {
  const map = new Map<string, Guest>();

  for (const moment of moments) {
    const species = moment.species || "Unknown Visitor";

    const existing = map.get(species);

    if (existing) {
      existing.visits += 1;
      existing.confidence = moment.confidence ?? existing.confidence;
    } else {
      map.set(species, {
        species,
        visits: 1,
        confidence: moment.confidence,
      });
    }
  }

  return Array.from(map.values()).sort((a, b) => b.visits - a.visits);
}

export default function GuestsCollection({ moments }: Props) {
  const guests = buildGuests(moments);

  return (
    <section className="mt-12">
      <div className="mb-4 flex items-end justify-between">
        <div>
          <p className="text-sm uppercase tracking-widest text-zinc-500">
            Guests
          </p>
          <h2 className="text-2xl font-semibold">Visitors collection</h2>
        </div>

        <p className="text-sm text-zinc-500">{guests.length} species</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {guests.map((guest) => (
          <div
            key={guest.species}
            className="rounded-3xl border border-zinc-800 bg-zinc-950 p-4"
          >
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-zinc-900 text-3xl">
              🐦
            </div>

            <h3 className="font-semibold">{guest.species}</h3>

            <p className="mt-1 text-sm text-zinc-500">
              {guest.visits} visit{guest.visits === 1 ? "" : "s"}
            </p>

            {guest.confidence !== null && (
              <p className="mt-3 text-xs text-emerald-400">
                AI match · {Math.round(guest.confidence * 100)}%
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}