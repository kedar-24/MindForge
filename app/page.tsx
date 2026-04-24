import Link from "next/link";

const paths = [
  {
    href: "/brain-dump",
    title: "Empty the noise",
    body: "Turn scattered thoughts into small, sortable pieces.",
  },
  {
    href: "/discomfort",
    title: "Track the edge",
    body: "Notice what you avoided, faced, or partially met.",
  },
  {
    href: "/insights",
    title: "See the pattern",
    body: "Review gentle signals about courage, avoidance, and load.",
  },
];

export default function Home() {
  return (
    <section className="grid gap-10 py-10 lg:grid-cols-[1fr_0.9fr] lg:items-center">
      <div>
        <p className="mb-4 text-sm font-medium uppercase tracking-[0.25em] text-emerald-200/70">
          Mental clarity
        </p>
        <h1 className="max-w-3xl text-5xl font-semibold leading-tight text-slate-50 sm:text-6xl">
          A quieter place to sort what is happening inside.
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300">
          MindForge helps you dump unstructured thoughts, separate signal from
          noise, and track how you respond to discomfort over time.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/brain-dump"
            className="rounded-full bg-emerald-200 px-5 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-950/20 transition hover:bg-emerald-100"
          >
            Start a brain dump
          </Link>
          <Link
            href="/discomfort"
            className="rounded-full border border-white/10 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:border-white/20 hover:bg-white/[0.04]"
          >
            Log discomfort
          </Link>
        </div>
      </div>

      <div className="grid gap-4">
        {paths.map((path) => (
          <Link
            key={path.href}
            href={path.href}
            className="rounded-2xl border border-white/10 bg-white/[0.045] p-5 shadow-2xl shadow-black/20 transition hover:-translate-y-0.5 hover:border-emerald-200/30 hover:bg-white/[0.07]"
          >
            <h2 className="text-lg font-semibold text-emerald-50">
              {path.title}
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">{path.body}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
