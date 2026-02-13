import { usePWAInstallPrompt } from '../../hooks/usePWAInstallPrompt';
import { useEffect, useState } from 'react'; // Added for local state

export function PWAInstallPrompt() {
  const {
    isInstallable,
    promptInstall,
    manualInstructions,
    showManualInstructions,
    dismissPrompt
  } = usePWAInstallPrompt();

  // Local state for manual instructions modal
  const [showInstructions, setShowInstructions] = useState(showManualInstructions);

  // Sync with hook state
  useEffect(() => {
    setShowInstructions(showManualInstructions);
  }, [showManualInstructions]);

  if (!isInstallable) return null;

  // Manual Instructions Modal for iOS
  if (showInstructions) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 animate-in fade-in duration-300">
        <div className="bg-white rounded-2xl max-w-md w-full p-6 animate-in slide-in-from-bottom duration-300">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl flex items-center justify-center">
              <span className="text-white font-bold text-lg">LF</span>
            </div>
            <div>
              <h3 className="font-bold text-lg text-gray-900">Install Labflow360</h3>
              <p className="text-sm text-gray-600">Follow these steps to install the app</p>
            </div>
          </div>

          {manualInstructions === 'ios' ? (
            <div className="space-y-4">
              <div className="bg-blue-50 rounded-lg p-4">
                <h4 className="font-semibold text-blue-900 mb-3">For iPhone/iPad:</h4>
                <ol className="space-y-3 text-sm text-blue-800">
                  <li className="flex items-start gap-3">
                    <span className="bg-blue-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold mt-0.5">1</span>
                    <span>Tap the <strong>Share</strong> button <span className="text-lg">⎙</span> at the bottom</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="bg-blue-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold mt-0.5">2</span>
                    <span>Scroll down and tap <strong>"Add to Home Screen"</strong></span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="bg-blue-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold mt-0.5">3</span>
                    <span>Tap <strong>"Add"</strong> in the top right corner</span>
                  </li>
                </ol>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={dismissPrompt} // ✅ Using dismissPrompt
                  className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 rounded-lg font-semibold hover:opacity-90 transition active:scale-95"
                >
                  Got It
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-semibold text-gray-900 mb-2">Manual Installation</h4>
                <p className="text-sm text-gray-600">
                  Look for the "Install" or "Add to Home Screen" option in your browser's menu.
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={dismissPrompt} // ✅ Using dismissPrompt
                  className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 rounded-lg font-semibold hover:opacity-90 transition active:scale-95"
                >
                  Okay
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Main Install Prompt
  return (
    <div className="fixed bottom-4 left-4 right-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white p-4 rounded-lg shadow-lg z-50 animate-in slide-in-from-bottom duration-300">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center">
            <span className="text-blue-600 font-bold text-lg">LF</span>
          </div>
          <div>
            <h3 className="font-semibold">Install Labflow360</h3>
            <p className="text-sm opacity-90">
              {manualInstructions === 'ios'
                ? 'Tap Install for setup instructions'
                : 'Get the full app experience with offline access'
              }
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={promptInstall}
            className="bg-white text-blue-600 px-4 py-2 rounded-lg font-semibold hover:bg-gray-100 transition active:scale-95"
          >
            Install
          </button>
          <button
            onClick={dismissPrompt} // ✅ Using dismissPrompt
            className="bg-transparent border border-white text-white px-3 py-2 rounded-lg hover:bg-white hover:bg-opacity-10 transition"
          >
            Later
          </button>
        </div>
      </div>
    </div>
  );
}