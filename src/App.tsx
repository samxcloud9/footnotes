import { useEffect, useState } from 'react';
import { AppShell } from './components/layout/AppShell';
import { Assistant } from './features/Assistant';
import { Onboarding, ONBOARDED_KEY } from './features/Onboarding';
import { Landing } from './landing/Landing';
import { MyYear } from './screens/MyYear';
import { Discover } from './screens/Discover';
import { NextYear } from './screens/NextYear';
import { MyStory } from './screens/MyStory';
import { Sources } from './screens/Sources';
import { Guide } from './screens/Guide';
import { TrustCentre } from './screens/TrustCentre';
import { navigate, useRoute } from './hooks/useRoute';
import { getActiveSample, useEngineHealth } from './hooks/useAnalysis';
import { useFootnotes } from './services/FootnotesProvider';

/** Composition root: routing, shell, assistant, onboarding. No data or business rules live here. */
export default function App() {
  const route = useRoute();
  const { version } = useFootnotes();
  const health = useEngineHealth();
  const [ask, setAsk] = useState(false);
  const [tour, setTour] = useState(false);
  const [sample, setSample] = useState<string | null>(getActiveSample);
  useEffect(() => setSample(getActiveSample()), [version, route]);
  useEffect(() => {
    if (route === 'landing') return;
    let seen = false;
    try { seen = !!localStorage.getItem(ONBOARDED_KEY); } catch { /* */ }
    if (!seen) setTour(true);
  }, [route]);

  if (route === 'landing') return <Landing />;

  const screen = {
    year: <MyYear />, discover: <Discover />, next: <NextYear />, story: <MyStory />, sources: <Sources />,
    guide: <Guide onRestartTour={() => setTour(true)} />, trust: <TrustCentre />,
  }[route];

  return (
    <AppShell route={route} onOpenAssistant={() => setAsk(true)} sampleName={sample}>
      {health.data && !['ready','configured'].includes(health.data.ai) && (
        <div role="alert" className="mt-6 flex flex-wrap items-center justify-between gap-3 border-l-4 border-ember bg-cream-light px-5 py-4">
          <p><b>{health.data.ai === 'missing-key' ? 'The AI engine isn’t configured.' : 'The AI engine needs attention.'}</b>{' '}
            <span className="text-ink/75">{health.data.ai === 'missing-key' ? 'The server has no model API key, so nothing can be analysed yet. No results are shown until it can.' : (health.data.message || 'Check the server and try again.')}</span></p>
          <button onClick={health.reload} className="min-h-[44px] font-semibold underline underline-offset-4">Check again</button>
        </div>
      )}
      <div key={route} className="animate-[pagein_.6s_var(--ease)_both]">{screen}</div>
      <style>{'@keyframes pagein{from{opacity:0;transform:translateY(12px)}}'}</style>
      <Assistant key={version} open={ask} onClose={() => setAsk(false)} />
      <Onboarding open={tour} onClose={() => setTour(false)} onTrySample={() => navigate('guide')} />
    </AppShell>
  );
}
