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
    showManualInstructions: boolean;
    dismissPrompt: () => void; // ✅ Added missing function
}

interface BeforeInstallPromptEvent extends Event {
    prompt(): Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function usePWAInstallPrompt(fallbackDelay = 3000): PWAInstallHook {
    const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
    const [isInstallable, setIsInstallable] = useState(false);
    const [isAlreadyInstalled, setIsAlreadyInstalled] = useState(false);
    const [installResult, setInstallResult] = useState<InstallResult | null>(null);
    const [manualInstructions, setManualInstructions] = useState<'ios' | 'android' | 'desktop' | undefined>(undefined);
    const [showManualInstructions, setShowManualInstructions] = useState(false);

    // Detect platform
    const detectPlatform = useCallback((): 'ios' | 'android' | 'desktop' => {
        const ua = navigator.userAgent;
        if (/iPad|iPhone|iPod/.test(ua)) return 'ios';
        if (/Android/.test(ua)) return 'android';
        return 'desktop';
    }, []);

    const isIOS = detectPlatform() === 'ios';

    const checkInstallationStatus = useCallback((): boolean => {
        const installed =
            window.matchMedia('(display-mode: standalone)').matches ||
            (('standalone' in navigator) && (navigator as any).standalone === true);

        setIsAlreadyInstalled(installed);
        return installed;
    }, []);

    // ✅ Added dismissPrompt function
    const dismissPrompt = useCallback(() => {
        // Store dismissal in localStorage for 7 days
        localStorage.setItem('pwa-prompt-dismissed', Date.now().toString());

        // Clear all states
        setDeferredPrompt(null);
        setIsInstallable(false);
        setShowManualInstructions(false);
        setManualInstructions(undefined);

      //  console.log('PWA prompt dismissed');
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
        // Check if user previously dismissed the prompt (within 7 days)
        const dismissedTime = localStorage.getItem('pwa-prompt-dismissed');
        if (dismissedTime) {
            const dismissedDate = parseInt(dismissedTime);
            const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
            if (dismissedDate > sevenDaysAgo) {
                return; // Don't show prompt if dismissed within 7 days
            } else {
                // Clear expired dismissal
                localStorage.removeItem('pwa-prompt-dismissed');
            }
        }

        if (checkInstallationStatus()) return;

        const handleBeforeInstallPrompt = (e: Event) => {
            e.preventDefault();
            setDeferredPrompt(e as BeforeInstallPromptEvent);
            setIsInstallable(true);
            setManualInstructions(undefined);
            setShowManualInstructions(false);
        };

        // Only listen for beforeinstallprompt on non-iOS devices
        if (!isIOS) {
            window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
        }

        const fallbackTimer = setTimeout(() => {
            if (!isInstallable && !checkInstallationStatus()) {
                const platform = detectPlatform();

                // For iOS, always show install button with manual instructions
                if (platform === 'ios') {
                    setManualInstructions('ios');
                    setIsInstallable(true);
                }
                // For Android/Desktop, only show if native prompt not available
                else if (!deferredPrompt) {
                    setManualInstructions(platform);
                    setIsInstallable(true);
                }
            }
        }, fallbackDelay);

        return () => {
            if (!isIOS) {
                window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
            }
            clearTimeout(fallbackTimer);
        };
    }, [isInstallable, fallbackDelay, checkInstallationStatus, isIOS, detectPlatform, deferredPrompt]);

    const promptInstall = useCallback(async (): Promise<boolean> => {
        if (checkInstallationStatus()) {
            dismissPrompt(); // Use dismissPrompt instead of manual state clearing
            return true;
        }

        const platform = detectPlatform();

        // iOS: Show manual instructions modal
        if (platform === 'ios' || manualInstructions === 'ios') {
            setShowManualInstructions(true);
            return false; // No actual installation happens
        }

        // Android/Desktop: Try native installation
        if (deferredPrompt) {
            try {
                await deferredPrompt.prompt();
                const choice = await deferredPrompt.userChoice;

                const result: InstallResult = { outcome: choice.outcome, platform };
                setInstallResult(result);

                // Clear states after installation attempt
                dismissPrompt();

                return choice.outcome === 'accepted';
            } catch (error) {
                console.error('PWA installation failed:', error);
                // On error, show manual instructions
                setShowManualInstructions(true);
                return false;
            }
        }

        // Fallback for Android/Desktop without native prompt
        setShowManualInstructions(true);
        return false;
    }, [deferredPrompt, checkInstallationStatus, manualInstructions, detectPlatform, dismissPrompt]);

    return {
        isInstallable: isInstallable && !isAlreadyInstalled,
        promptInstall,
        isAlreadyInstalled,
        installResult,
        manualInstructions,
        showManualInstructions,
        dismissPrompt, // ✅ Now properly returned
    };
}