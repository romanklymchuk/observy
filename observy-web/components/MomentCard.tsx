import { Moment } from "@/types/moment";

type Props = {
  moment: Moment;
};

function formatTime(date: string) {
  return new Date(date).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString([], {
    month: "short",
    day: "numeric",
  });
}

export default function MomentCard({ moment }: Props) {
  const photo = moment.photo
    ? `http://localhost:4000${moment.photo}`
    : "/demo/great-tit.jpg";

  const audio = moment.audio
    ? `http://localhost:4000${moment.audio}`
    : undefined;

  return (
    <article className="relative pl-10 pb-10">
      {/* Timeline Dot */}
      <div
        className="absolute left-0 top-3 h-4 w-4 rounded-full"
        style={{ background: "var(--accent)" }}
      />

      {/* Timeline Line */}
      <div
        className="absolute left-[7px] top-7 bottom-0 w-px"
        style={{ background: "var(--timeline)" }}
      />

      <div
        className="overflow-hidden rounded-[34px] border shadow-sm"
        style={{
          background: "var(--card)",
          borderColor: "var(--border)",
        }}
      >
        {/* Header */}
        <div className="flex items-start justify-between p-8">
          <div>
            <h2 className="text-5xl font-bold leading-none">
              {formatTime(moment.capturedAt)}
            </h2>

            <p
              className="mt-3 text-lg"
              style={{ color: "var(--muted)" }}
            >
              {formatDate(moment.capturedAt)} · Kyiv Balcony
            </p>
          </div>

          <div
            className="rounded-full border px-5 py-2 text-sm"
            style={{
              background: "var(--background)",
              borderColor: "var(--border)",
              color: "var(--muted)",
            }}
          >
            Detected
          </div>
        </div>

        {/* Photo */}
        <img
          src={photo}
          alt={moment.species}
          className="h-[420px] w-full object-cover"
        />

        {/* Content */}
        <div className="p-8">
          <h3 className="text-4xl font-semibold">
            {moment.species}
            {moment.confidence !== null && (
  <p className="mt-1 text-sm text-emerald-400">
    AI match · {Math.round(moment.confidence * 100)}%
  </p>
)}
          </h3>

          <div className="mt-6 flex flex-wrap gap-3">
            <div
              className="rounded-full px-5 py-3"
              style={{ background: "var(--background)" }}
            >
              🌡 {moment.temperature ?? "--"}°C
            </div>

            <div
              className="rounded-full px-5 py-3"
              style={{ background: "var(--background)" }}
            >
              💧 {moment.humidity ?? "--"}%
            </div>
          </div>

          {audio && (
            <div
              className="mt-8 rounded-3xl p-5"
              style={{ background: "var(--background)" }}
            >
              <p
                className="mb-3 text-xs tracking-[0.25em] uppercase"
                style={{ color: "var(--muted)" }}
              >
                Listen
              </p>

              <audio
                controls
                className="w-full"
                src={audio}
              />
            </div>
          )}
        </div>
      </div>
    </article>
  );
}