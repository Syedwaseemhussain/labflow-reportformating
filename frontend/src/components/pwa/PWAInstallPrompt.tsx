import { usePWAInstallPrompt } from '../../hooks/usePWAInstallPrompt';

export function PWAInstallPrompt() {
  const { isInstallable, promptInstall, manualInstructions } = usePWAInstallPrompt();

  if (!isInstallable) return null;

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
              {manualInstructions
                ? 'Follow instructions to install on your device'
                : 'Get the full app experience with offline access'}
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
            onClick={() => {
              localStorage.setItem('pwa-prompt-dismissed', Date.now().toString());
              window.location.reload();
            }}
            className="bg-transparent border border-white text-white px-3 py-2 rounded-lg hover:bg-white hover:bg-opacity-10 transition"
          >
            Later
          </button>
        </div>
      </div>
    </div>
  );
}
