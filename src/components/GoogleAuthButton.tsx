import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '@/src/context/AuthContext';
import { api, authApi, getApiErrorMessage } from '@/src/services/api';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (opts: {
            client_id: string;
            callback: (resp: { credential?: string }) => void;
          }) => void;
          renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
        };
      };
    };
  }
}

interface GoogleAuthButtonProps {
  label?: string;
  onSuccess: () => void;
}

function isTrustedOAuthOrigin(origin: string): boolean {
  if (origin === window.location.origin) return true;
  if (api.defaults.baseURL) {
    try {
      return origin === new URL(api.defaults.baseURL).origin;
    } catch {
      return false;
    }
  }
  return false;
}

export function GoogleAuthButton({ label = 'Continue with Google', onSuccess }: GoogleAuthButtonProps) {
  const { authConfig, loginWithGoogle, refreshUser } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const popupRef = useRef<Window | null>(null);
  const pollTimerRef = useRef<number | null>(null);
  const gisContainerRef = useRef<HTMLDivElement>(null);

  const useServerOAuthFlow = Boolean(authConfig?.googleOAuthFlowEnabled);
  const clientId = (authConfig?.googleClientId || import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
  const useGisFallback = Boolean(!useServerOAuthFlow && clientId && authConfig?.googleEnabled);

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  // Listen for completion message from the OAuth popup callback (strict same-origin + popup source check)
  useEffect(() => {
    const handleMessage = async (event: MessageEvent) => {
      if (!isTrustedOAuthOrigin(event.origin)) return;
      if (!popupRef.current || event.source !== popupRef.current) return;

      const data = event.data as { type?: string; error?: string } | undefined;
      if (!data?.type) return;

      if (data.type === 'OAUTH_AUTH_SUCCESS') {
        stopPolling();
        popupRef.current = null;
        try {
          await refreshUser();
          const { user } = await authApi.me();
          if (user) {
            setError(null);
            toast.success(`Welcome, ${user.name}.`);
            onSuccess();
          } else {
            const msg = 'Session could not be verified. Please allow cookies and try again.';
            setError(msg);
            toast.error(msg);
          }
        } catch (err) {
          const msg = getApiErrorMessage(err, 'Could not complete sign-in session.');
          setError(msg);
          toast.error(msg);
        } finally {
          setBusy(false);
        }
      } else if (data.type === 'OAUTH_AUTH_ERROR') {
        stopPolling();
        popupRef.current = null;
        setBusy(false);
        const msg = data.error || 'Google authentication failed. Please try again.';
        setError(msg);
        toast.error(msg);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
      stopPolling();
    };
  }, [onSuccess, refreshUser, stopPolling]);

  // Direct GIS fallback if only Client ID (without Client Secret) is configured
  useEffect(() => {
    if (!useGisFallback || !gisContainerRef.current) return;

    let cancelled = false;

    const initGis = () => {
      if (cancelled || !gisContainerRef.current || !window.google?.accounts?.id) return;
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (response) => {
          if (!response.credential) {
            const msg = 'Google sign-in did not return a credential.';
            setError(msg);
            toast.error(msg);
            return;
          }
          setBusy(true);
          setError(null);
          try {
            const user = await loginWithGoogle(response.credential);
            toast.success(`Welcome, ${user.name}.`);
            onSuccess();
          } catch (err) {
            const msg = getApiErrorMessage(err, 'Google sign-in failed.');
            setError(msg);
            toast.error(msg);
          } finally {
            setBusy(false);
          }
        },
      });
      gisContainerRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(gisContainerRef.current, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        width: '100%',
        text: 'continue_with',
      });
    };

    if (window.google?.accounts?.id) {
      initGis();
      return () => {
        cancelled = true;
      };
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initGis;
    script.onerror = () => {
      if (!cancelled) {
        setError('Could not load Google Sign-In script.');
      }
    };
    document.head.appendChild(script);

    return () => {
      cancelled = true;
    };
  }, [clientId, loginWithGoogle, onSuccess, useGisFallback]);

  const handlePopupOAuth = async () => {
    setError(null);
    setBusy(true);

    try {
      const { url } = await authApi.getGoogleUrl();
      const width = 520;
      const height = 640;
      const left = window.screenX + Math.max(0, (window.outerWidth - width) / 2);
      const top = window.screenY + Math.max(0, (window.outerHeight - height) / 2);

      // Open Google's authorization URL directly (never a container route)
      const popup = window.open(
        url,
        'drivefleet_google_oauth',
        `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`,
      );

      if (!popup) {
        setBusy(false);
        const msg = 'Popup blocked. Please allow popups for this site and try again.';
        setError(msg);
        toast.error(msg);
        return;
      }

      popupRef.current = popup;
      stopPolling();

      pollTimerRef.current = window.setInterval(async () => {
        if (!popup.closed) return;
        stopPolling();
        popupRef.current = null;
        // Re-check session in case a COOP header severed window.opener
        try {
          const { user } = await authApi.me();
          if (user) {
            await refreshUser();
            setError(null);
            toast.success(`Welcome, ${user.name}.`);
            onSuccess();
          }
        } catch {
          // User closed popup before completing sign-in
        } finally {
          setBusy(false);
        }
      }, 500);
    } catch (err) {
      setBusy(false);
      const msg = getApiErrorMessage(
        err,
        'Google Sign-In is not configured yet. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET on the server.',
      );
      setError(msg);
      toast.error(msg);
    }
  };

  if (useGisFallback) {
    return (
      <div className="space-y-2">
        <div className="w-full min-h-[44px] flex items-center justify-center">
          <div
            ref={gisContainerRef}
            className={`w-full flex justify-center ${busy ? 'opacity-60 pointer-events-none' : ''}`}
          />
        </div>
        {error && (
          <p role="alert" className="text-xs text-red-600 dark:text-red-400 text-center">
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handlePopupOAuth}
        disabled={busy}
        aria-busy={busy}
        className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 min-h-[44px] rounded-lg border border-slate-300 dark:border-[#24324d] bg-white dark:bg-[#111a2d] text-slate-800 dark:text-slate-100 text-sm font-medium hover:bg-slate-50 dark:hover:bg-[#162138] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {busy ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin text-blue-600 dark:text-blue-400 shrink-0" />
            <span>Connecting to Google...</span>
          </>
        ) : (
          <>
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            <span>{label}</span>
          </>
        )}
      </button>
      {error && (
        <p role="alert" className="text-xs text-red-600 dark:text-red-400 text-center leading-relaxed">
          {error}
        </p>
      )}
    </div>
  );
}
