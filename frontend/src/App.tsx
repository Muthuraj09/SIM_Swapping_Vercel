import { useState } from 'react';
import axios from 'axios';
import ProgressIndicator from './components/ProgressIndicator';
import Step1KenInput from './components/Step1KenInput';
import Step2DeviceInfo from './components/Step2DeviceInfo';
import Step3IccidInput from './components/Step3IccidInput';
import Step4CSPValidation from './components/Step4CSPValidation';
import Step5Complete from './components/Step5Complete';
import { lookupKEN, validateCSP, getErrorMessage } from './api';
import { DeviceInfo, KENLookupResponse, CSPValidationResult } from './types';

const STEP_LABELS = ['Enter KEN', 'Verify Device', 'Scan SIM', 'Validate CSP', 'Complete'];

interface CompletedSwap {
  device: DeviceInfo;
  simIccid: string;
  cspResult: CSPValidationResult;
}

function App() {
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Step data
  const [ken, setKen] = useState('');
  const [kenData, setKenData] = useState<KENLookupResponse | null>(null);
  const [selectedDevice, setSelectedDevice] = useState<DeviceInfo | null>(null);
  const [simIccid, setSimIccid] = useState('');
  const [cspResult, setCspResult] = useState<CSPValidationResult | null>(null);

  // Track completed swaps
  const [completedSwaps, setCompletedSwaps] = useState<CompletedSwap[]>([]);
  const [completedDeviceTypes, setCompletedDeviceTypes] = useState<string[]>([]);

  // Step 1: KEN lookup
  const handleStep1Next = async (kenInput: string) => {
    setIsLoading(true);
    setError(null);

    try {
      const data = await lookupKEN(kenInput);
      setKen(kenInput);
      setKenData(data);
      setCompletedSwaps([]);
      setCompletedDeviceTypes([]);
      setCurrentStep(2);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  // Step 2: Device selection
  const handleStep2Next = (device: DeviceInfo) => {
    setSelectedDevice(device);
    setSimIccid('');
    setCspResult(null);
    setError(null);
    setCurrentStep(3);
  };

  // Step 3: ICCID submission → CSP validation
  const handleStep3Next = async (iccid: string) => {
    if (!selectedDevice) return;

    setIsLoading(true);
    setError(null);

    try {
      const result = await validateCSP(iccid, selectedDevice.deviceType, selectedDevice.country);
      setSimIccid(iccid);
      setCspResult(result);
      setCurrentStep(4);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  // Step 4: CSP validated — mark device as done, check for remaining
  const handleStep4Next = () => {
    if (selectedDevice && cspResult) {
      // Mark this device as completed
      const newSwap: CompletedSwap = {
        device: selectedDevice,
        simIccid,
        cspResult,
      };
      const updatedSwaps = [...completedSwaps, newSwap];
      const updatedCompletedTypes = [...completedDeviceTypes, selectedDevice.deviceType];

      setCompletedSwaps(updatedSwaps);
      setCompletedDeviceTypes(updatedCompletedTypes);

      // Check if there are remaining device types to swap
      const remainingTypes = kenData?.deviceTypes.filter(
        (t) => !updatedCompletedTypes.includes(t)
      ) || [];

      if (remainingTypes.length > 0) {
        // Go back to Step 2 to handle next device
        setSelectedDevice(null);
        setSimIccid('');
        setCspResult(null);
        setError(null);
        setCurrentStep(2);
      } else {
        // All devices done → go to completion
        setCurrentStep(5);
      }
    } else {
      setCurrentStep(5);
    }
  };

  // Step 4: Go back to re-scan
  const handleStep4Retry = () => {
    setCspResult(null);
    setSimIccid('');
    setError(null);
    setCurrentStep(3);
  };

  // Reset entire workflow
  const handleReset = () => {
    setCurrentStep(1);
    setIsLoading(false);
    setError(null);
    setKen('');
    setKenData(null);
    setSelectedDevice(null);
    setSimIccid('');
    setCspResult(null);
    setCompletedSwaps([]);
    setCompletedDeviceTypes([]);
  };

  // Reload database
  const handleReloadDB = async () => {
    try {
      await axios.post('/api/admin/reload-database');
      alert('Database reloaded successfully!');
    } catch {
      alert('Failed to reload database.');
    }
  };

  // Get remaining device types for Step 2
  const getRemainingDevices = () => {
    if (!kenData) return [];
    return kenData.devices.filter(
      (d) => !completedDeviceTypes.includes(d.deviceType)
    );
  };

  const getRemainingDeviceTypes = () => {
    if (!kenData) return [];
    return kenData.deviceTypes.filter(
      (t) => !completedDeviceTypes.includes(t)
    );
  };

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-800">
            <span className="text-blue-600">KONE</span> SIM Swapping
          </h1>
          <div className="flex items-center gap-3">
            <button
              onClick={handleReloadDB}
              className="text-xs text-gray-400 hover:text-blue-600 min-h-[44px] flex items-center"
              title="Reload database (picks up new Excel data)"
            >
              🔄 Reload DB
            </button>
            {currentStep > 1 && currentStep < 5 && (
              <button
                onClick={handleReset}
                className="text-sm text-gray-500 hover:text-gray-700 underline min-h-[44px] flex items-center"
              >
                Start Over
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* Progress Indicator */}
        <ProgressIndicator
          currentStep={currentStep}
          totalSteps={STEP_LABELS.length}
          stepLabels={STEP_LABELS}
          onStepClick={(step) => setCurrentStep(step)}
        />

        {/* Completed swaps banner */}
        {completedSwaps.length > 0 && currentStep < 5 && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-sm text-green-700 font-medium">
              ✅ Completed: {completedSwaps.map((s) => s.device.deviceType).join(', ')}
            </p>
            {getRemainingDeviceTypes().length > 0 && (
              <p className="text-xs text-green-600 mt-1">
                Remaining: {getRemainingDeviceTypes().join(', ')}
              </p>
            )}
          </div>
        )}

        {/* Step Content */}
        <div className="bg-white rounded-xl shadow-sm border p-6 sm:p-8">
          {currentStep === 1 && (
            <Step1KenInput
              onNext={handleStep1Next}
              isLoading={isLoading}
              error={error}
            />
          )}

          {currentStep === 2 && kenData && (
            <Step2DeviceInfo
              devices={getRemainingDevices()}
              deviceTypes={getRemainingDeviceTypes()}
              hasMultipleTypes={getRemainingDeviceTypes().length > 1}
              onNext={handleStep2Next}
              onBack={() => setCurrentStep(1)}
            />
          )}

          {currentStep === 3 && (
            <Step3IccidInput
              onNext={handleStep3Next}
              onBack={() => setCurrentStep(2)}
              isLoading={isLoading}
              error={error}
            />
          )}

          {currentStep === 4 && cspResult && (
            <Step4CSPValidation
              cspResult={cspResult}
              simIccid={simIccid}
              onNext={handleStep4Next}
              onRetry={handleStep4Retry}
            />
          )}

          {currentStep === 5 && (
            <Step5Complete
              ken={ken}
              completedSwaps={completedSwaps}
              onReset={handleReset}
            />
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
