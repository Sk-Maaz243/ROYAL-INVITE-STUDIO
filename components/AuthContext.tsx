import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  CheckCircle2,
  Loader2,
  Mail,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import {
  auth,
  completeEmailOtpSignIn,
  db,
  getIdTokenOrNull,
  getSavedEmailForOtpLink,
  handleFirestoreError,
  isEmailOtpReturnUrl,
  isOwnerUser,
  isTransientFirestoreOfflineError,
  OperationType,
  OWNER_EMAIL,
  sendEmailSignInOtpLink,
  signInWithGoogle,
  signOutUser,
  testConnection,
} from '../lib/firebase';

export type WorkspaceChoice = 'customer' | 'owner';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isOwner: boolean;
  authError: string;
  clearAuthError: () => void;
  loginWithGoogle: (opts?: { promptOwnerChoice?: boolean }) => Promise<User | null>;
  sendEmailLink: (email: string) => Promise<{ ok: boolean; error?: string }>;
  openLoginModal: (opts?: { promptOwnerChoice?: boolean }) => void;
  closeLoginModal: () => void;
  logout: () => Promise<void>;
  getToken: () => Promise<string | null>;
  ownerSwitcherOpen: boolean;
  closeOwnerSwitcher: () => void;
  onSelectWorkspace?: (choice: WorkspaceChoice) => void;
  registerWorkspaceHandler: (cb: ((choice: WorkspaceChoice) => void) | undefined) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const inFlightProfileSyncs = new Map<string, Promise<void>>();
const syncedProfileKeys = new Set<string>();

function isPermissionDenied(err: unknown): boolean {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: string }).code || '')
      : '';
  const msg = err instanceof Error ? err.message : String(err);
  return code === 'permission-denied' || msg.includes('Missing or insufficient permissions');
}

async function syncUserProfile(user: User): Promise<void> {
  if (!user.email || !user.emailVerified) return;
  const displayName = (user.displayName || user.email.split('@')[0] || 'Guest').slice(0, 120);
  const photoURL = (user.photoURL || '').slice(0, 500);
  const syncKey = `${user.uid}|${displayName}|${photoURL}`;

  if (syncedProfileKeys.has(syncKey)) return;

  const existingPromise = inFlightProfileSyncs.get(user.uid);
  if (existingPromise) {
    await existingPromise;
    return;
  }

  const run = (async () => {
    const userRef = doc(db, 'users', user.uid);
    const applyUpdateIfChanged = async (data: Record<string, unknown>) => {
      const updates: Record<string, unknown> = {};
      if (data.displayName !== displayName) updates.displayName = displayName;
      if (photoURL && data.photoURL !== photoURL) updates.photoURL = photoURL;
      if (Object.keys(updates).length === 0) {
        syncedProfileKeys.add(syncKey);
        return;
      }
      updates.updatedAt = serverTimestamp();
      await updateDoc(userRef, updates);
      syncedProfileKeys.add(syncKey);
    };

    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        await applyUpdateIfChanged(snap.data() as Record<string, unknown>);
        return;
      }

      const payload: Record<string, unknown> = {
        uid: user.uid,
        email: user.email,
        displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (photoURL) payload.photoURL = photoURL;

      try {
        await setDoc(userRef, payload);
        syncedProfileKeys.add(syncKey);
      } catch (createErr) {
        // Cross-tab create race: if another tab created the profile right before setDoc,
        // Firestore evaluates it as an update and rejects createdAt changes. Re-read & update.
        if (isPermissionDenied(createErr)) {
          const retrySnap = await getDoc(userRef);
          if (retrySnap.exists()) {
            await applyUpdateIfChanged(retrySnap.data() as Record<string, unknown>);
            return;
          }
        }
        throw createErr;
      }
    } catch (err) {
      if (isTransientFirestoreOfflineError(err)) {
        console.warn('User profile sync deferred while Firestore is temporarily unreachable.');
        return;
      }
      try {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
      } catch {
        // logged structurally; don't block login UI
      }
    }
  })().finally(() => {
    inFlightProfileSyncs.delete(user.uid);
  });

  inFlightProfileSyncs.set(user.uid, run);
  await run;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const [ownerSwitcherOpen, setOwnerSwitcherOpen] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [promptOwnerOnLogin, setPromptOwnerOnLogin] = useState(true);
  const [emailInput, setEmailInput] = useState('');
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailSentTo, setEmailSentTo] = useState('');
  const [emailLinkReturnPending, setEmailLinkReturnPending] = useState(false);
  const [modalError, setModalError] = useState('');
  const [workspaceHandler, setWorkspaceHandler] = useState<
    ((choice: WorkspaceChoice) => void) | undefined
  >(undefined);

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setLoading(false);
      if (nextUser) {
        await syncUserProfile(nextUser);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!isEmailOtpReturnUrl()) return;
    const saved = getSavedEmailForOtpLink();
    if (saved) {
      setEmailBusy(true);
      completeEmailOtpSignIn(saved)
        .then(async (cred) => {
          if (typeof window !== 'undefined') {
            window.history.replaceState({}, document.title, window.location.pathname);
          }
          await syncUserProfile(cred.user);
          if (isOwnerUser(cred.user)) {
            setOwnerSwitcherOpen(true);
          }
        })
        .catch((err) => {
          setModalError(
            err instanceof Error
              ? err.message
              : 'Email sign-in link expired or invalid. Please request a new link.',
          );
          setLoginModalOpen(true);
        })
        .finally(() => setEmailBusy(false));
    } else {
      setEmailLinkReturnPending(true);
      setLoginModalOpen(true);
    }
  }, []);

  const isOwner = useMemo(() => isOwnerUser(user), [user]);

  const registerWorkspaceHandler = useCallback(
    (cb: ((choice: WorkspaceChoice) => void) | undefined) => {
      setWorkspaceHandler(() => cb);
    },
    [],
  );

  const loginWithGoogle = useCallback(
    async (opts?: { promptOwnerChoice?: boolean }) => {
      setAuthError('');
      try {
        const cred = await signInWithGoogle();
        const signedIn = cred.user;
        if (!signedIn.emailVerified) {
          setAuthError('Please use a verified Google account.');
          await signOutUser();
          return null;
        }
        await syncUserProfile(signedIn);
        if (isOwnerUser(signedIn) && opts?.promptOwnerChoice !== false) {
          setOwnerSwitcherOpen(true);
        }
        return signedIn;
      } catch (err: unknown) {
        const code =
          err && typeof err === 'object' && 'code' in err
            ? String((err as { code?: string }).code || '')
            : '';
        if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
          return null;
        }
        if (code === 'auth/unauthorized-domain') {
          const host = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
          setAuthError(
            `Yeh domain ("${host}") Firebase Authorized domains mein added nahi hai. Firebase Console (project: pro-edition-zdx1j) → Authentication → Settings → Authorized domains → Add domain mein "${host}" add karein.`,
          );
          return null;
        }
        setAuthError(
          err instanceof Error
            ? err.message
            : 'Unable to sign in with Google right now.',
        );
        return null;
      }
    },
    [],
  );

  const sendEmailLink = useCallback(async (rawEmail: string) => {
    const cleanEmail = rawEmail.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { ok: false, error: 'Please enter a valid email address.' };
    }
    try {
      await sendEmailSignInOtpLink(cleanEmail);
      return { ok: true };
    } catch (err: unknown) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code?: string }).code || '')
          : '';
      if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
        return {
          ok: false,
          error: `Yeh domain ("${host}") Firebase Authorized domains mein added nahi hai. Firebase Console (project: pro-edition-zdx1j) → Authentication → Settings → Authorized domains → Add domain mein "${host}" add karein.`,
        };
      }
      if (code === 'auth/operation-not-allowed') {
        return {
          ok: false,
          error:
            'Email OTP link is not enabled yet. Owner: Enable Email/Password → Email link (passwordless sign-in) in Firebase Console Authentication.',
        };
      }
      if (code === 'auth/invalid-email') {
        return { ok: false, error: 'Please enter a valid email address.' };
      }
      if (code === 'auth/too-many-requests') {
        return { ok: false, error: 'Too many requests. Please wait a minute and try again.' };
      }
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Could not send email sign-in link.',
      };
    }
  }, []);

  const openLoginModal = useCallback((opts?: { promptOwnerChoice?: boolean }) => {
    setModalError('');
    setEmailSentTo('');
    setPromptOwnerOnLogin(opts?.promptOwnerChoice !== false);
    setLoginModalOpen(true);
  }, []);

  const closeLoginModal = useCallback(() => {
    setLoginModalOpen(false);
    setModalError('');
    setEmailLinkReturnPending(false);
  }, []);

  const handleModalEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError('');
    setEmailBusy(true);
    try {
      if (emailLinkReturnPending && isEmailOtpReturnUrl()) {
        const cred = await completeEmailOtpSignIn(emailInput);
        if (typeof window !== 'undefined') {
          window.history.replaceState({}, document.title, window.location.pathname);
        }
        await syncUserProfile(cred.user);
        setEmailLinkReturnPending(false);
        setLoginModalOpen(false);
        if (isOwnerUser(cred.user)) {
          setOwnerSwitcherOpen(true);
        }
        return;
      }
      const res = await sendEmailLink(emailInput);
      if (!res.ok) {
        setModalError(res.error || 'Could not send email link.');
        return;
      }
      setEmailSentTo(emailInput.trim().toLowerCase());
    } catch (err) {
      setModalError(
        err instanceof Error ? err.message : 'Email sign-in failed. Please retry.',
      );
    } finally {
      setEmailBusy(false);
    }
  };

  const logout = useCallback(async () => {
    setOwnerSwitcherOpen(false);
    await signOutUser();
  }, []);

  const getToken = useCallback(() => getIdTokenOrNull(), []);

  const chooseWorkspace = (choice: WorkspaceChoice) => {
    setOwnerSwitcherOpen(false);
    if (workspaceHandler) {
      workspaceHandler(choice);
    } else if (choice === 'owner' && typeof window !== 'undefined') {
      window.location.href = '/admin';
    }
  };

  const value: AuthContextValue = useMemo(
    () => ({
      user,
      loading,
      isOwner,
      authError,
      clearAuthError: () => setAuthError(''),
      loginWithGoogle,
      sendEmailLink,
      openLoginModal,
      closeLoginModal,
      logout,
      getToken,
      ownerSwitcherOpen,
      closeOwnerSwitcher: () => setOwnerSwitcherOpen(false),
      onSelectWorkspace: workspaceHandler,
      registerWorkspaceHandler,
    }),
    [
      user,
      loading,
      isOwner,
      authError,
      loginWithGoogle,
      sendEmailLink,
      openLoginModal,
      closeLoginModal,
      logout,
      getToken,
      ownerSwitcherOpen,
      workspaceHandler,
      registerWorkspaceHandler,
    ],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}

      {/* Owner Workspace Switcher Modal — appears strictly when smaiagent243@gmail.com signs in */}
      {ownerSwitcherOpen && isOwner && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#e0b861]/35 bg-[#12201c] p-6 shadow-2xl text-[#f6f0e3]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#e0b861] flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Verified Owner Account
                </p>
                <h3 className="mt-1 font-display text-2xl font-semibold text-[#f6f0e3] flex items-center gap-2">
                  <span>Welcome back,</span>
                  <span className="font-script text-3xl text-[#e0b861] leading-none">SK</span>
                </h3>
                <p className="mt-1 text-xs text-[#c2baa8]">
                  Signed in as <span className="font-mono font-semibold text-[#f6f0e3]">{OWNER_EMAIL}</span>. Choose where you want to go:
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOwnerSwitcherOpen(false)}
                aria-label="Close workspace switcher"
                className="w-8 h-8 rounded-full bg-[#1b2f29] hover:bg-[#243d35] flex items-center justify-center text-[#f6f0e3] cursor-pointer shrink-0 border border-[#e0b861]/20"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => chooseWorkspace('owner')}
                className="p-4 rounded-xl border border-[#e0b861]/55 bg-gradient-to-br from-[#215945] to-[#163a2e] text-[#f6f0e3] text-left hover:from-[#286b53] hover:to-[#1b4638] transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-5 h-5 text-[#e0b861] mb-2" />
                <span className="block text-sm font-semibold">Owner Backend</span>
                <span className="block text-[11px] text-[#dbe6df] mt-0.5">
                  Review screenshots, confirm payments &amp; unlock links
                </span>
              </button>
              <button
                type="button"
                onClick={() => chooseWorkspace('customer')}
                className="p-4 rounded-xl border border-[#c8a45a]/25 bg-[#182924] text-[#f6f0e3] text-left hover:border-[#e0b861]/55 transition-colors cursor-pointer"
              >
                <Sparkles className="w-5 h-5 text-[#e0b861] mb-2" />
                <span className="block text-sm font-semibold">Customer Studio</span>
                <span className="block text-[11px] text-[#c2baa8] mt-0.5">
                  Browse demos, customize cards &amp; view customer view
                </span>
              </button>
            </div>

            <div className="mt-4 flex items-center justify-between text-[11px] text-[#a9b3ab]">
              <span className="inline-flex items-center gap-1">
                <UserCheck className="w-3.5 h-3.5 text-[#49b380]" />
                Only your verified ID sees Owner Backend
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Dual Login Modal — Google Sign-In & Email OTP / Passwordless Link */}
      {loginModalOpen && (
        <div className="fixed inset-0 z-[115] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#e0b861]/35 bg-[#12201c] p-6 shadow-2xl text-[#f6f0e3] space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#e0b861] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Royal Invite Studio ·</span>
                  <span className="font-script text-lg normal-case tracking-normal text-[#f5d88b] leading-none">
                    SK
                  </span>
                </p>
                <h3 className="mt-1 font-display text-2xl font-semibold text-[#f6f0e3]">
                  {emailLinkReturnPending ? 'Confirm Your Email' : 'Login / Register'}
                </h3>
                <p className="mt-1 text-xs text-[#c2baa8]">
                  {emailLinkReturnPending
                    ? 'Re-enter the email address where you received the sign-in link to finish logging in.'
                    : 'Sign in with Google or get a secure one-click OTP login link right in your email inbox.'}
                </p>
              </div>
              <button
                type="button"
                onClick={closeLoginModal}
                aria-label="Close login modal"
                className="w-8 h-8 rounded-full bg-[#1b2f29] hover:bg-[#243d35] flex items-center justify-center text-[#f6f0e3] cursor-pointer shrink-0 border border-[#e0b861]/20"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!emailLinkReturnPending && (
              <>
                <button
                  type="button"
                  onClick={async () => {
                    const signed = await loginWithGoogle({
                      promptOwnerChoice: promptOwnerOnLogin,
                    });
                    if (signed) setLoginModalOpen(false);
                  }}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-[#287256] to-[#1e5742] hover:from-[#308464] hover:to-[#24684f] border border-[#e0b861]/45 text-[#f6f0e3] text-sm font-semibold shadow-lg transition-colors cursor-pointer flex items-center justify-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4 text-[#f5d88b]" />
                  <span>Continue with Google</span>
                </button>

                <div className="flex items-center gap-3 text-[10px] uppercase tracking-widest text-[#9fb0a7]">
                  <span className="h-px flex-1 bg-[#e0b861]/20" />
                  <span>OR EMAIL OTP LINK</span>
                  <span className="h-px flex-1 bg-[#e0b861]/20" />
                </div>
              </>
            )}

            {emailSentTo ? (
              <div className="p-4 rounded-xl bg-[#16382b] border border-[#59d395]/40 text-xs space-y-2 text-[#d6f9e6]">
                <p className="font-semibold flex items-center gap-1.5 text-[#8ef0bc]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  Login Link Sent!
                </p>
                <p className="leading-relaxed">
                  Humne <strong className="text-white font-mono">{emailSentTo}</strong> par ek secure login link bheja hai. Apna Inbox / Spam folder check karke link click karein.
                </p>
              </div>
            ) : (
              <form onSubmit={handleModalEmailSubmit} className="space-y-3">
                <label className="block">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-[#e0b861] mb-1.5">
                    Email Address
                  </span>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#9fb0a7] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      required
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="yourname@gmail.com"
                      className="w-full rounded-xl border border-[#e0b861]/28 bg-[#0f1c18] pl-9 pr-3.5 py-2.5 text-sm text-[#f6f0e3] placeholder:text-[#7a8a82] focus:outline-none focus:border-[#e0b861]"
                    />
                  </div>
                </label>
                <button
                  type="submit"
                  disabled={emailBusy}
                  className="w-full py-2.5 rounded-xl border border-[#e0b861]/50 bg-[#1a2e28] hover:bg-[#e0b861] hover:text-[#0f1c18] text-[#f5d88b] text-xs font-semibold tracking-wide transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-2"
                >
                  {emailBusy ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Mail className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {emailLinkReturnPending
                      ? 'Verify & Sign In'
                      : 'Send Email Login Link'}
                  </span>
                </button>
              </form>
            )}

            {(modalError || authError) && (
              <p className="text-xs font-medium text-[#f28b8b] leading-relaxed">
                {modalError || authError}
              </p>
            )}
          </div>
        </div>
      )}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return ctx;
}
