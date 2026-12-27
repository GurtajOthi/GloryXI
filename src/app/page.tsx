export default function Home() {
  return (
    <main className="grid min-h-dvh place-items-center bg-slate-950 px-5 text-center text-white">
      <div>
        <h1 className="text-5xl font-bold tracking-tight sm:text-7xl">
          {brand.name}
        </h1>
        <p className="mt-4 text-lg text-slate-200 sm:text-xl">
          {brand.tagline}
        </p>
        <p className="mt-8 inline-flex items-center gap-2 text-sm text-emerald-300">
          <span aria-hidden="true" className="size-2 rounded-full bg-current" />
          In development
        </p>
      </div>
    </main>
  );
}
import { brand } from '@/lib/brand';
