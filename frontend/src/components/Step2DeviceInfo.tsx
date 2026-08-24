import React, { useState } from 'react';
import { DeviceInfo } from '../types';

interface Step2Props {
  devices: DeviceInfo[];
  deviceTypes: string[];
  hasMultipleTypes: boolean;
  onNext: (selectedDevice: DeviceInfo) => void;
  onBack?: () => void;
}

const Step2DeviceInfo: React.FC<Step2Props> = ({
  devices,
  deviceTypes,
  hasMultipleTypes,
  onNext,
  onBack,
}) => {
  const [selectedType, setSelectedType] = useState<string>(
    hasMultipleTypes ? '' : deviceTypes[0] || ''
  );

  const selectedDevices = devices.filter((d) => d.deviceType === selectedType);
  const canProceed = selectedType !== '';

  const handleNext = () => {
    if (canProceed) {
      const device = selectedDevices[0] || devices.find((d) => d.deviceType === selectedType);
      if (device) {
        onNext(device);
      }
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h2 className="text-xl font-bold text-gray-800 mb-2">Device Information</h2>
      <p className="text-gray-600 mb-6">
        Verify the device details below and select the device type.
      </p>

      {/* Device Type Selection */}
      {hasMultipleTypes && (
        <div className="mb-6">
          <label htmlFor="device-type-select" className="block text-sm font-medium text-gray-700 mb-1">
            Select Device Type
          </label>
          <select
            id="device-type-select"
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="w-full px-4 py-3 text-lg border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-500 min-h-[44px]"
          >
            <option value="">-- Select Device Type --</option>
            {deviceTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>
      )}

      {!hasMultipleTypes && deviceTypes.length === 1 && (
        <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-700">
            <strong>Device Type:</strong> {deviceTypes[0]}
          </p>
        </div>
      )}

      {/* Device Information Table */}
      <div className="overflow-x-auto mb-6">
        <table className="w-full border-collapse border border-gray-200 text-sm">
          <thead>
            <tr className="bg-gray-50">
              <th className="border border-gray-200 px-3 py-2 text-left font-medium text-gray-700">KEN</th>
              <th className="border border-gray-200 px-3 py-2 text-left font-medium text-gray-700">Device Type</th>
              <th className="border border-gray-200 px-3 py-2 text-left font-medium text-gray-700">ICCID</th>
              <th className="border border-gray-200 px-3 py-2 text-left font-medium text-gray-700">KM Number</th>
              <th className="border border-gray-200 px-3 py-2 text-left font-medium text-gray-700">Country</th>
              <th className="border border-gray-200 px-3 py-2 text-left font-medium text-gray-700">Status</th>
            </tr>
          </thead>
          <tbody>
            {(selectedType ? selectedDevices : devices).map((device, index) => (
              <tr
                key={index}
                className={`${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}
                  ${device.deviceType === selectedType ? 'ring-2 ring-blue-300' : ''}
                `}
              >
                <td className="border border-gray-200 px-3 py-2">{device.ken}</td>
                <td className="border border-gray-200 px-3 py-2 font-medium">{device.deviceType}</td>
                <td className="border border-gray-200 px-3 py-2 font-mono text-xs">{device.iccid}</td>
                <td className="border border-gray-200 px-3 py-2">{device.kmNumber}</td>
                <td className="border border-gray-200 px-3 py-2">{device.country}</td>
                <td className="border border-gray-200 px-3 py-2">
                  <span className={`px-2 py-1 rounded text-xs font-medium
                    ${device.status?.toLowerCase() === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}
                  `}>
                    {device.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex gap-3">
        {onBack && (
          <button
            onClick={onBack}
            className="flex-1 py-3 px-6 text-lg font-semibold rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 min-h-[44px]"
          >
            Back
          </button>
        )}
        <button
          onClick={handleNext}
          disabled={!canProceed}
          className={`flex-1 py-3 px-6 text-lg font-semibold rounded-lg transition-colors min-h-[44px]
            ${canProceed
              ? 'bg-blue-600 text-white hover:bg-blue-700 active:bg-blue-800'
              : 'bg-gray-200 text-gray-400 cursor-not-allowed'
            }
          `}
        >
          Next
        </button>
      </div>
    </div>
  );
};

export default Step2DeviceInfo;
