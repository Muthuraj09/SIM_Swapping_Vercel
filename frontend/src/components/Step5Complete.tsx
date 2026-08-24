import { DeviceInfo, CSPValidationResult } from '../types';

interface CompletedSwap {
  device: DeviceInfo;
  simIccid: string;
  cspResult: CSPValidationResult;
}

interface Step5Props {
  ken: string;
  completedSwaps: CompletedSwap[];
  onReset: () => void;
}

const Step5Complete: React.FC<Step5Props> = ({ ken, completedSwaps, onReset }) => {
  return (
    <div className="max-w-lg mx-auto">
      <div className="text-center mb-6">
        <span className="text-5xl">🎉</span>
        <h2 className="text-2xl font-bold text-green-700 mt-3 mb-2">SIM Swap Complete</h2>
        <p className="text-gray-600">
          All device types for KEN <strong>{ken}</strong> have been processed successfully.
        </p>
      </div>

      {/* Summary of all completed swaps */}
      <div className="bg-gray-50 rounded-lg p-4 mb-8">
        <h3 className="font-semibold text-gray-800 mb-3">Summary</h3>
        <div className="space-y-4">
          {completedSwaps.map((swap, index) => (
            <div key={index} className="bg-white rounded-lg border p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-gray-800">{swap.device.deviceType}</span>
                <span className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded">✅ Done</span>
              </div>
              <dl className="text-sm space-y-1">
                <div className="flex justify-between">
                  <dt className="text-gray-500">Country:</dt>
                  <dd className="text-gray-800">{swap.device.country}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-gray-500">KM Number:</dt>
                  <dd className="text-gray-800">{swap.device.kmNumber}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-gray-500">New SIM ICCID:</dt>
                  <dd className="font-mono text-xs text-gray-800">{swap.simIccid}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-gray-500">CSP:</dt>
                  <dd className="text-gray-800 text-xs">
                    {swap.cspResult.matched ? swap.cspResult.actualCSP : swap.cspResult.expectedCSP}
                  </dd>
                </div>
              </dl>
            </div>
          ))}
        </div>
      </div>

      <button
        onClick={onReset}
        className="w-full py-3 px-6 text-lg font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 active:bg-blue-800 min-h-[44px]"
      >
        Start New Session
      </button>
    </div>
  );
};

export default Step5Complete;
