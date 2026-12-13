// Stars page: pick what to look at. Each box is a link to its own page.

import Head from 'next/head';
import Link from 'next/link';

const cyParts = [
  { cyName: 'Night sky', cyNote: 'The whole sky in one circle. Turn the time.', cyHref: '/stars/sky' },
  { cyName: 'Planets up close', cyNote: 'A 50° circle around the sun, moon and each planet.', cyHref: '/stars/planets' },
];

export default function CyStarsHome() {
  return (
    <>
      <Head>
        <title>Stars</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <div className="min-h-screen bg-slate-900 text-white px-4 py-10 flex flex-col items-center">
        <div className="w-full max-w-xl text-sm text-slate-400 mb-4">
          <Link href="/learn" className="hover:text-white">
            ← Home
          </Link>
        </div>
        <h1 className="text-3xl mb-2">Stars</h1>
        <p className="text-slate-400 mb-8">Pick a page.</p>
        <div className="w-full max-w-xl grid gap-4 sm:grid-cols-2">
          {cyParts.map((p) => (
            <Link
              key={p.cyName}
              href={p.cyHref}
              className="rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 p-6"
            >
              <div className="text-xl mb-1">{p.cyName}</div>
              <div className="text-sm text-slate-400">{p.cyNote}</div>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
