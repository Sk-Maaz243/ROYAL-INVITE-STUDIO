import React, { useCallback, useEffect, useState } from 'react';
import { AuthProvider } from './components/AuthContext';
import { Cinematic3DInvite } from './components/Cinematic3DInvite';
import { InvitationView } from './components/InvitationView';
import { StudioBuilder } from './components/StudioBuilder';
import {
  build3DDemoInvite,
  type Scene3DPresetId,
} from './types/cinematic3d';
import {
  CREATOR_AUTHOR,
  CREATOR_SIGNATURE,
  getThemeDemoInvite,
  resolveThemeKey,
  THEMES,
  type InviteData,
  type ThemeKey,
} from './types/invite';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Something unexpected happened.',
    };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-[#0d1714] text-[#f6f0e3] p-6 text-center">
          <div className="w-full max-w-md rounded-2xl border border-[#e0b861]/30 bg-[#14231e] p-6 sm:p-8 shadow-2xl space-y-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#e0b861]">
              {CREATOR_SIGNATURE}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#f6f0e3]">
              Something went wrong
            </h1>
            <p className="text-sm text-[#c2baa8] leading-relaxed">
              We hit an unexpected issue while displaying this screen. Tap below to reload cleanly on your device.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#2c8060] to-[#1e5a44] border border-[#e0b861]/45 text-[#f6f0e3] text-xs font-semibold cursor-pointer"
              >
                Reload App
              </button>
              <button
                type="button"
                onClick={() => {
                  window.location.href = '/';
                }}
                className="px-5 py-2.5 rounded-xl bg-[#1a2e28] border border-[#e0b861]/30 text-[#f5d88b] text-xs font-semibold cursor-pointer"
              >
                Go Home
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

type RouteState =
  | { kind: 'studio' }
  | { kind: 'admin' }
  | { kind: 'demo'; theme: ThemeKey }
  | { kind: 'demo3d'; presetId: Scene3DPresetId }
  | { kind: 'invite'; slug: string }
  | { kind: 'edit'; slug: string; editKey: string };

function parseLocation(): RouteState {
  const pathname = window.location.pathname;
  const search = new URLSearchParams(window.location.search);

  if (/^\/admin\/?$/i.test(pathname)) {
    return { kind: 'admin' };
  }

  const demo3dMatch = /^\/demo-3d\/([a-z0-9_-]+)\/?$/i.exec(pathname);
  if (demo3dMatch) {
    return { kind: 'demo3d', presetId: demo3dMatch[1] as Scene3DPresetId };
  }

  const demoMatch = /^\/demo\/([a-z0-9_-]+)\/?$/i.exec(pathname);
  if (demoMatch) {
    return { kind: 'demo', theme: resolveThemeKey(demoMatch[1]) };
  }

  const inviteMatch = /^\/invite\/([a-z0-9_-]+)\/?$/i.exec(pathname);
  if (inviteMatch) {
    return { kind: 'invite', slug: inviteMatch[1] };
  }

  const editMatch = /^\/edit\/([a-z0-9_-]+)\/?$/i.exec(pathname);
  if (editMatch) {
    return {
      kind: 'edit',
      slug: editMatch[1],
      editKey: search.get('key') || '',
    };
  }

  return { kind: 'studio' };
}

function AppRoutes() {
  const [route, setRoute] = useState<RouteState>(() => parseLocation());
  const [loadedInvite, setLoadedInvite] = useState<InviteData | null>(null);
  const [loadedCreator, setLoadedCreator] = useState<string>(CREATOR_SIGNATURE);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');

  const navigate = useCallback((path: string) => {
    window.history.pushState({}, '', path);
    setRoute(parseLocation());
    window.scrollTo({ top: 0 });
  }, []);

  useEffect(() => {
    const onPop = () => setRoute(parseLocation());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (route.kind === 'invite') {
      setLoading(true);
      setLoadError('');
      fetch(`/api/invites/${encodeURIComponent(route.slug)}`)
        .then(async (res) => {
          const json = await res.json();
          if (!res.ok) throw new Error(json.error || 'Invitation not found.');
          return json as { data: InviteData; createdBy?: string };
        })
        .then((payload) => {
          if (!cancelled) {
            setLoadedInvite(payload.data);
            setLoadedCreator(payload.createdBy || CREATOR_SIGNATURE);
            document.title = `${payload.data.bride} — ${CREATOR_SIGNATURE}`;
          }
        })
        .catch((err) => {
          if (!cancelled) {
            setLoadError(
              err instanceof Error ? err.message : 'Unable to load invitation.',
            );
          }
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    } else if (route.kind === 'edit') {
      setLoading(true);
      setLoadError('');
      fetch(
        `/api/invites/${encodeURIComponent(route.slug)}/edit?key=${encodeURIComponent(route.editKey)}`,
      )
        .then(async (res) => {
          const json = await res.json();
          if (!res.ok) {
            throw new Error(json.error || 'Invalid private edit link.');
          }
          return json.data as InviteData;
        })
        .then((data) => {
          if (!cancelled) setLoadedInvite(data);
        })
        .catch((err) => {
          if (!cancelled) {
            setLoadError(
              err instanceof Error ? err.message : 'Unable to open editor.',
            );
          }
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    } else {
      setLoadedInvite(null);
      setLoadedCreator(CREATOR_SIGNATURE);
      setLoadError('');
      setLoading(false);
      document.title =
        route.kind === 'demo'
          ? `${THEMES[route.theme].name} — ${CREATOR_SIGNATURE}`
          : `${CREATOR_SIGNATURE} — ${CREATOR_AUTHOR}`;
    }
    return () => {
      cancelled = true;
    };
  }, [route]);

  if (loading) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center gap-3 bg-[#0d1714] text-[#f6f0e3] px-6 text-center">
        <div className="w-9 h-9 rounded-full border-2 border-[#e0b861]/25 border-t-[#e0b861] animate-spin" />
        <p className="font-display text-2xl sm:text-3xl">Loading your invitation...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-[#0d1714] text-[#f6f0e3] p-6 text-center">
        <div className="w-full max-w-md rounded-2xl border border-[#e0b861]/30 bg-[#14231e] p-6 sm:p-8 shadow-2xl space-y-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#e0b861]">
            {CREATOR_SIGNATURE}
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#f6f0e3]">
            Invitation Unavailable
          </h1>
          <p className="text-sm text-[#c2baa8] leading-relaxed">{loadError}</p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-[#1a2e28] border border-[#e0b861]/35 text-[#f5d88b] text-xs font-semibold cursor-pointer"
            >
              Try Again
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#2c8060] to-[#1e5a44] border border-[#e0b861]/45 text-[#f6f0e3] text-xs font-semibold cursor-pointer"
            >
              Back to Studio
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (route.kind === 'demo3d') {
    const demoData = build3DDemoInvite(route.presetId);
    return (
      <Cinematic3DInvite
        invite={demoData}
        presetId={route.presetId}
        isDemo={true}
        onBack={() => navigate('/')}
        onUseThisDesign={() => navigate('/')}
      />
    );
  }

  if (route.kind === 'demo') {
    const demoData = getThemeDemoInvite(route.theme);
    return (
      <InvitationView
        invite={demoData}
        isDemo={true}
        createdBy={CREATOR_SIGNATURE}
        onBack={() => navigate('/')}
      />
    );
  }

  if (route.kind === 'invite' && loadedInvite) {
    if (loadedInvite.is3D) {
      return (
        <Cinematic3DInvite
          invite={loadedInvite}
          presetId={loadedInvite.scene3DPreset as Scene3DPresetId | undefined}
          isDemo={false}
        />
      );
    }
    return (
      <InvitationView
        invite={loadedInvite}
        isDemo={false}
        createdBy={loadedCreator}
      />
    );
  }

  if (route.kind === 'edit' && loadedInvite) {
    return (
      <StudioBuilder
        initialInvite={loadedInvite}
        editingSlug={route.slug}
        editingKey={route.editKey}
        adminMode={true}
        onOpenDemo={(t) => navigate(`/demo/${t}`)}
      />
    );
  }

  if (route.kind === 'admin') {
    return (
      <StudioBuilder
        adminMode={true}
        onOpenDemo={(t) => navigate(`/demo/${t}`)}
      />
    );
  }

  return <StudioBuilder onOpenDemo={(t) => navigate(`/demo/${t}`)} />;
}

export default function App() {
  return (
    <AppErrorBoundary>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </AppErrorBoundary>
  );
}
