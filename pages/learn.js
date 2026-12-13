// Home page: pick a topic. Each box is a link to its own page.
// Voice and Stars are ready.
// (The old pages, like the sky page and cy-voice, are not linked here. They still work by their own address.)

import Head from 'next/head';
import Link from 'next/link';

const cyTopics = [
  { cyName: 'Voice', cyNote: 'See your voice: waves, vowels, letters.', cyHref: '/voice' },
  { cyName: 'Stars', cyNote: 'The night sky: a round map and a time slider.', cyHref: '/stars' },
];

export default function Home() {
  return (
    <>
      <Head>
        <title>Learning</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <div className="min-h-screen bg-slate-900 text-white px-4 py-10 flex flex-col items-center">
        <h1 className="text-3xl mb-2">Learning</h1>
        <p className="text-slate-400 mb-8">Pick a topic.</p>
        <div className="w-full max-w-xl grid gap-4 sm:grid-cols-2">
          {cyTopics.map((t) =>
            t.cyHref ? (
              <Link
                key={t.cyName}
                href={t.cyHref}
                className="rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 p-6"
              >
                <div className="text-xl mb-1">{t.cyName}</div>
                <div className="text-sm text-slate-400">{t.cyNote}</div>
              </Link>
            ) : (
              <div key={t.cyName} className="rounded-xl border border-slate-800 bg-slate-900 p-6 opacity-50">
                <div className="text-xl mb-1">{t.cyName}</div>
                <div className="text-sm text-slate-400">{t.cyNote}</div>
              </div>
            )
          )}
        </div>
      </div>
    </>
  );
}
