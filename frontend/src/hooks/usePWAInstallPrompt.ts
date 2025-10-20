import { useEffect, useState, useCallback } from "react";

interface InstallResult {
    outcome: 'accepted' | 'dismissed';
    platform: 'ios' | 'android' | 'desktop';
}

interface PWAInstallHook {
    isInstallable: boolean;
    promptInstall: () => Promise<boolean>;
    isAlreadyInstalled: boolean;
    installResult: InstallResult | null;
    manualInstructions?: 'ios' | 'android' | 'desktop';
}

interface BeforeInstallPromptEvent extends Event {
    prompt(): Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function usePWAInstallPrompt(fallbackDelay = 8000): PWAInstallHook {
    const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
    const [isInstallable, setIsInstallable] = useState(false);
    const [isAlreadyInstalled, setIsAlreadyInstalled] = useState(false);
    const [installResult, setInstallResult] = useState<InstallResult | null>(null);
    const [manualInstructions, setManualInstructions] = useState<'ios' | 'android' | 'desktop' | undefined>(undefined);

    const checkInstallationStatus = useCallback((): boolean => {
        const installed =
            window.matchMedia('(display-mode: standalone)').matches ||
            (('standalone' in navigator) && (navigator as any).standalone === true);

        setIsAlreadyInstalled(installed);
        return installed;
    }, []);

    const trackInstallEvent = useCallback((event: string, metadata?: any) => {
        if (process.env.NODE_ENV === 'production' && typeof gtag !== 'undefined') {
            gtag('event', event, {
                event_category: 'pwa_installation',
                event_label: metadata?.platform || navigator.platform,
                value: metadata?.outcome === 'accepted' ? 1 : 0,
                ...metadata
            });
        }
    }, []);

    useEffect(() => {
        if (checkInstallationStatus()) return;

        const handleBeforeInstallPrompt = (e: Event) => {
            e.preventDefault();
            setDeferredPrompt(e as BeforeInstallPromptEvent);
            setIsInstallable(true);

            if (process.env.NODE_ENV === 'production') {
                trackInstallEvent('pwa_install_prompt_shown');
            }
        };

        window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

        const fallbackTimer = setTimeout(() => {
            if (!isInstallable && !checkInstallationStatus()) {
                const ua = navigator.userAgent;
                let platform: 'ios' | 'android' | 'desktop' = 'desktop';

                if (/iPad|iPhone|iPod/.test(ua)) platform = 'ios';
                else if (/Android/.test(ua)) platform = 'android';

                setManualInstructions(platform);
                setIsInstallable(true);

                if (process.env.NODE_ENV === 'production') {
                    trackInstallEvent('pwa_manual_fallback_activated');
                }
            }
        }, fallbackDelay);

        return () => {
            window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
            clearTimeout(fallbackTimer);
        };
    }, [isInstallable, fallbackDelay, checkInstallationStatus, trackInstallEvent]);

    const promptInstall = useCallback(async (): Promise<boolean> => {
        if (checkInstallationStatus()) {
            setIsInstallable(false);
            setManualInstructions(undefined);
            return true;
        }

        const ua = navigator.userAgent;
        const platform: 'ios' | 'android' | 'desktop' =
            /iPad|iPhone|iPod/.test(ua) ? 'ios' :
                /Android/.test(ua) ? 'android' : 'desktop';

        if (process.env.NODE_ENV === 'production') {
            trackInstallEvent('pwa_install_initiated', { platform });
        }

        // ✅ Native PWA installation
        if (deferredPrompt) {
            try {
                await deferredPrompt.prompt();
                const choice = await deferredPrompt.userChoice;

                const result: InstallResult = { outcome: choice.outcome, platform };
                setInstallResult(result);

                setDeferredPrompt(null);
                setIsInstallable(false);
                setManualInstructions(undefined);

                if (process.env.NODE_ENV === 'production') {
                    trackInstallEvent(`pwa_install_${choice.outcome}`, { platform });
                }

                return choice.outcome === 'accepted';
            } catch (error) {
                if (process.env.NODE_ENV === 'production') {
                    trackInstallEvent('pwa_install_error', { platform, error: 'Install failed' });
                }
                return false;
            }
        }

        // ✅ Manual installation flow
        setIsInstallable(false);
        return true;
    }, [deferredPrompt, checkInstallationStatus, trackInstallEvent]);

    return {
        isInstallable: isInstallable && !isAlreadyInstalled,
        promptInstall,
        isAlreadyInstalled,
        installResult,
        manualInstructions,
    };
}