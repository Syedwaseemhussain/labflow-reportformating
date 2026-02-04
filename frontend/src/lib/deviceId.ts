// lib/deviceId.ts
export async function getOrCreateDeviceId(): Promise<string> {
    const DEVICE_ID_KEY = 'labflow_device_id';
    const DEVICE_ID_PERSISTENT_KEY = 'labflow_device_id_persistent';

    // ✅ 1. Try to get from persistent storage first
    let deviceId = localStorage.getItem(DEVICE_ID_PERSISTENT_KEY);

    if (deviceId) {
        // ✅ Update regular storage too (for compatibility)
        localStorage.setItem(DEVICE_ID_KEY, deviceId);
        return deviceId;
    }

    // ✅ 2. Try regular storage
    deviceId = localStorage.getItem(DEVICE_ID_KEY);

    if (!deviceId) {
        // ✅ 3. Generate new fingerprint (improved)
        deviceId = generateDeviceFingerprint();

        // ✅ Save in BOTH storages
        localStorage.setItem(DEVICE_ID_KEY, deviceId);
        localStorage.setItem(DEVICE_ID_PERSISTENT_KEY, deviceId);
    }

    return deviceId;
}

function generateDeviceFingerprint(): string {
    try {
        // ✅ More stable fingerprint components
        const fingerprintComponents = [
            navigator.userAgent,
            navigator.language,
            navigator.hardwareConcurrency || 'unknown',
            navigator.maxTouchPoints || 'unknown',
            screen.colorDepth,
            // Use screen.availWidth/Height (more stable than screen.width/height)
            screen.availWidth,
            screen.availHeight,
            window.devicePixelRatio || 1,
            new Date().getTimezoneOffset(),
            // Platform info
            navigator.platform,
            // WebGL renderer (if available)
            getWebGLRenderer(),
        ].join('|');

        // ✅ Better hashing (no btoa issues)
        return simpleHash(fingerprintComponents).substring(0, 32);
    } catch (error) {
        // ✅ Fallback to UUID if fingerprint fails
        console.warn('Device fingerprint failed, using UUID fallback', error);
        return generateFallbackId();
    }
}

function simpleHash(str: string): string {
    // ✅ Simple but effective hash for fingerprint
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash).toString(36) + str.length.toString(36);
}

function getWebGLRenderer(): string {
    try {
        const canvas = document.createElement('canvas');
        const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
        if (gl) {
            const debugInfo = (gl as WebGLRenderingContext).getExtension('WEBGL_debug_renderer_info');
            if (debugInfo) {
                const renderer = (gl as WebGLRenderingContext).getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
                return renderer || 'no-webgl-renderer';
            }
        }
    } catch (e) {
        // Silent fail
    }
    return 'no-webgl';
}

function generateFallbackId(): string {
    // ✅ Fallback: UUID + timestamp
    return 'fallback_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

// ✅ Optional: Migration helper for existing users
export function migrateOldDeviceId(): void {
    const OLD_KEY = 'labflow_device_id';
    const NEW_PERSISTENT_KEY = 'labflow_device_id_persistent';

    const oldId = localStorage.getItem(OLD_KEY);
    if (oldId && !localStorage.getItem(NEW_PERSISTENT_KEY)) {
        localStorage.setItem(NEW_PERSISTENT_KEY, oldId);
    }
}