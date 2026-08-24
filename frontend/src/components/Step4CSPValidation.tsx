import { useState } from 'react';
import { CSPValidationResult } from '../types';
import { changeCSP, getErrorMessage } from '../api';

interface Step4Props {
  cspResult: CSPValidationResult;
  simIccid: string;
  onNext: () => void;
  onRetry: () => void;
}

const Step4CSPValidation: React.FC<Step4Props> = ({ cspResult, simIccid, onNext, onRetry }) => {
  const [isChangingCSP, setIsChangingCSP] = useState(false);
  const [changeError, setChangeError] = useState<string | null>(null);
  const [changeSuccess, setChangeSuccess] = useState(false);

  const handleChangeCSP = async () => {
    if (!cspResult.requiredCSPChange) return;

    setIsChangingCSP(true);
    setChangeError(null);

    try {
      await changeCSP(simIccid, cspResult.requiredCSPChange);
      setChangeSuccess(true);
    } catch (error) {
      setChangeError(getErrorMessage(error));
    } finally {
      setIsChangingCSP(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto">
      <h2 className="text-xl font-bold text-gray-800 mb-2">CSP Validation</h2>
      <p className="text-gray-600 mb-6">
        Checking the Customer Service Profile for SIM compatibility.
      </p>

      {/* CSP Match - Success */}
      {cspResult.matched && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
          <div className="flex items-center mb-2">
            <span className="text-2xl mr-3">✅</span>
            <h3 className="font-semibold text-green-800">CSP Profile Matches</h3>
          </div>
          <p className="text-sm text-green-700 ml-9">{cspResult.message}</p>
          <div className="mt-3 ml-9 text-sm text-green-600">
            <p><strong>CSP:</strong> {cspResult.actualCSP}</p>
          </div>
        </div>
      )}

      {/* CSP Mismatch */}
      {!cspResult.matched && !changeSuccess && (
        <div className="mb-6">
          {/* Mismatch Info */}
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg mb-4">
            <div className="flex items-center mb-2">
              <span className="text-2xl mr-3">⚠️</span>
              <h3 className="font-semibold text-amber-800">CSP Mismatch Detected</h3>
            </div>
            <p className="text-sm text-amber-700 ml-9 mb-3"></p>
            <div className="ml-9 text-sm space-y-1">
              <p><strong>Current CSP:</strong> {cspResult.actualCSP || 'N/A'}</p>
              <p><strong>Expected CSP:</strong> {cspResult.expectedCSP || 'N/A'}</p>
              {cspResult.recommendedSIM && (
                <p><strong>Recommended SIM (Part Number):</strong> {cspResult.recommendedSIM}</p>
              )}
            </div>
          </div>

          {/* Two Options */}
          <div className="space-y-3">
            <p className="text-sm font-medium text-gray-700">Choose an option:</p>

            {/* Option 1: Change CSP */}
            <div className="p-4 border border-gray-200 rounded-lg hover:border-blue-300 transition-colors">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-medium text-gray-800">Option 1: Change CSP</h4>
                  <p className="text-sm text-gray-600 mt-1">
                    Change the CSP on the current SIM ({simIccid.substring(0, 6)}...{simIccid.substring(16)}) to <strong>{cspResult.expectedCSP}</strong>
                  </p>
                </div>
              </div>
              <button
                onClick={handleChangeCSP}
                disabled={isChangingCSP}
                className="mt-3 w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 active:bg-blue-800 disabled:bg-gray-300 min-h-[44px] font-medium"
              >
                {isChangingCSP ? (
                  <span className="flex items-center justify-center">
                    <svg className="animate-spin h-4 w-4 mr-2" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Changing CSP...
                  </span>
                ) : (
                  `Change CSP to "${cspResult.expectedCSP}"`
                )}
              </button>

              {/* Change error */}
              {changeError && (
                <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-sm text-red-700">{changeError}</p>
                  <button
                    onClick={handleChangeCSP}
                    className="mt-2 text-sm text-red-600 underline hover:text-red-800"
                  >
                    Retry
                  </button>
                </div>
              )}
            </div>

            {/* Option 2: Try a different SIM */}
            <div className="p-4 border border-gray-200 rounded-lg hover:border-blue-300 transition-colors">
              <div>
                <h4 className="font-medium text-gray-800">Option 2: Check for New SIM ICCID</h4>
                <p className="text-sm text-gray-600 mt-1">
                  Go back and enter/scan a different SIM that already has the correct CSP profile ({cspResult.expectedCSP}).
                </p>
                {cspResult.recommendedSIM && (
                  <p className="text-sm text-blue-700 mt-1">
                    💡 Look for SIM with part number: <strong>{cspResult.recommendedSIM}</strong>
                  </p>
                )}
              </div>
              <button
                onClick={onRetry}
                className="mt-3 w-full px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 active:bg-gray-100 min-h-[44px] font-medium"
              >
                Enter Different SIM ICCID
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CSP Change Success */}
      {changeSuccess && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
          <div className="flex items-center mb-2">
            <span className="text-2xl mr-3">✅</span>
            <h3 className="font-semibold text-green-800">CSP Changed Successfully</h3>
          </div>
          <p className="text-sm text-green-700 ml-9">
            The CSP has been updated to "<strong>{cspResult.requiredCSPChange}</strong>". The SIM is now ready for use.
          </p>
        </div>
      )}

      {/* Next button (only when CSP matches or change succeeded) */}
      {(cspResult.matched || changeSuccess) && (
        <button
          onClick={onNext}
          className="w-full py-3 px-6 text-lg font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 active:bg-blue-800 min-h-[44px]"
        >
          Next
        </button>
      )}
    </div>
  );
};

export default Step4CSPValidation;
