import React, { useState } from 'react';
import BarcodeScanner from './BarcodeScanner';

interface Step3Props {
  onNext: (iccid: string) => void;
  onBack?: () => void;
  isLoading: boolean;
  error: string | null;
}

const Step3IccidInput: React.FC<Step3Props> = ({ onNext, onBack, isLoading, error }) => {
  const [iccid, setIccid] = useState('');
  const [showScanner, setShowScanner] = useState(false);

  const isValid = /^\d{20}$/.test(iccid);

  // Detect if device has camera support (show scanner on all devices with camera)
  const hasMediaDevices = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  const canScan = hasMediaDevices;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 20);
    setIccid(value);
  };

  const handleScanResult = (result: string) => {
    setIccid(result.slice(0, 20));
    setShowScanner(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isValid && !isLoading) {
      onNext(iccid);
    }
  };

  return (
    <div className="max-w-md mx-auto">
      <h2 className="text-xl font-bold text-gray-800 mb-2">Enter SIM ICCID</h2>
      <p className="text-gray-600 mb-6">
        Enter or scan the 20-digit SIM ICCID number from the new SIM card.
      </p>

      <form onSubmit={handleSubmit}>
        <div className="mb-4">
          <label htmlFor="iccid-input" className="block text-sm font-medium text-gray-700 mb-1">
            SIM ICCID Number
          </label>
          <div className="flex gap-2">
            <input
              id="iccid-input"
              type="text"
              inputMode="numeric"
              pattern="\d*"
              maxLength={20}
              value={iccid}
              onChange={handleChange}
              placeholder="Enter 20-digit ICCID"
              className={`flex-1 px-4 py-3 text-lg border rounded-lg focus:outline-none focus:ring-2 font-mono
                ${error ? 'border-red-500 focus:ring-red-200' : 'border-gray-300 focus:ring-blue-200 focus:border-blue-500'}
              `}
              disabled={isLoading}
              autoFocus
              aria-describedby="iccid-help iccid-error"
            />
            {canScan && (
              <button
                type="button"
                onClick={() => setShowScanner(true)}
                className="px-4 py-3 bg-gray-100 border border-gray-300 rounded-lg hover:bg-gray-200 active:bg-gray-300 min-w-[44px] min-h-[44px] flex items-center justify-center"
                title="Scan barcode"
                disabled={isLoading}
              >
                📷
              </button>
            )}
          </div>
          <p id="iccid-help" className="mt-1 text-sm text-gray-500">
            {iccid.length}/20 digits
          </p>
        </div>

        {/* Inline validation message */}
        {iccid.length > 0 && !isValid && (
          <p className="mb-4 text-sm text-amber-600" role="alert">
            SIM ICCID must be exactly 20 digits
          </p>
        )}

        {/* API error message */}
        {error && (
          <div id="iccid-error" className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg" role="alert">
            <p className="text-sm text-red-700 flex items-center">
              <span className="mr-2">⚠️</span>
              {error}
            </p>
          </div>
        )}

        <div className="flex gap-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="flex-1 py-3 px-6 text-lg font-semibold rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 min-h-[44px]"
            >
              Back
            </button>
          )}
          <button
            type="submit"
            disabled={!isValid || isLoading}
            className={`flex-1 py-3 px-6 text-lg font-semibold rounded-lg transition-colors min-h-[44px]
              ${isValid && !isLoading
                ? 'bg-blue-600 text-white hover:bg-blue-700 active:bg-blue-800'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
              }
            `}
          >
            {isLoading ? (
              <span className="flex items-center justify-center">
                <svg className="animate-spin h-5 w-5 mr-2" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Validating CSP...
              </span>
            ) : (
              'Next'
            )}
          </button>
        </div>
      </form>

      {/* Barcode Scanner Modal */}
      {showScanner && (
        <BarcodeScanner
          onScanResult={handleScanResult}
          onClose={() => setShowScanner(false)}
        />
      )}
    </div>
  );
};

export default Step3IccidInput;
