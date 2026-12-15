import { useState } from 'react';
import { Check, Copy, Download, ExternalLink, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'button' | 'card';
}

export function PWAInstallButton({ variant = 'button' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [copied, setCopied] = useState(false);

  if (isInstalled || dismissed) {
    return null;
  }

  const handleAction = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const inIframe =
    typeof window !== 'undefined' && window.self !== window.top;

  return (
    <>
      {variant === 'card' ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-slate-900 truncate">
                Install Al Furqan App
              </div>
              <div className="text-xs text-slate-500 truncate">
                Add to your phone home screen for 1-tap daily check-ins
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleAction}
              className="min-h-[40px] px-3.5 inline-flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-xl transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Install App</span>
            </button>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label="Dismiss install banner"
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center text-slate-400 hover:text-slate-700 rounded-xl"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={handleAction}
          className="min-h-[44px] px-4 inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
        >
          <Download className="w-4 h-4" />
          <span>{isIOS ? 'Install on iPhone' : 'Install App'}</span>
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuide(false);
          }}
        >
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-display text-base font-bold text-slate-900">
                Install Al Furqan Racing App
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close"
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {inIframe && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
                Preview window ke andar browser install prompt block hota hai. Phone ya desktop par install karne ke liye app link ko seedha Chrome ya Safari mein open karein.
              </div>
            )}

            {isIOS ? (
              <ol className="space-y-2 text-sm text-slate-600 list-decimal list-inside">
                <li>
                  Safari mein neeche <strong className="text-slate-900">Share</strong> icon tap karein.
                </li>
                <li>
                  Neeche scroll karke{' '}
                  <strong className="text-slate-900">Add to Home Screen</strong> select karein.
                </li>
                <li>
                  Top-right par <strong className="text-slate-900">Add</strong> tap karein.
                </li>
              </ol>
            ) : (
              <div className="space-y-3 text-xs sm:text-sm text-slate-600">
                <div>
                  <div className="font-semibold text-slate-900">Android (Chrome)</div>
                  <p className="mt-0.5">
                    Chrome ke top-right <strong className="text-slate-900">⋮</strong> menu mein{' '}
                    <strong className="text-slate-900">Install app</strong> ya{' '}
                    <strong className="text-slate-900">Add to Home screen</strong> tap karein.
                  </p>
                </div>
                <div>
                  <div className="font-semibold text-slate-900">iPhone / iPad (Safari)</div>
                  <p className="mt-0.5">
                    Safari toolbar mein <strong className="text-slate-900">Share</strong> button tap karke{' '}
                    <strong className="text-slate-900">Add to Home Screen</strong> choose karein.
                  </p>
                </div>
                <div>
                  <div className="font-semibold text-slate-900">Desktop (Chrome / Edge)</div>
                  <p className="mt-0.5">
                    Address bar ke right side par <strong className="text-slate-900">Install</strong> icon click karein.
                  </p>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleCopyLink}
                className="flex-1 min-h-[44px] px-4 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Link Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copy App Link</span>
                  </>
                )}
              </button>

              {inIframe && (
                <a
                  href={window.location.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-h-[44px] px-4 inline-flex items-center justify-center gap-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Open in New Tab</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-16 lg:bottom-5 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline — Showing cached data</span>
    </div>
  );
}
