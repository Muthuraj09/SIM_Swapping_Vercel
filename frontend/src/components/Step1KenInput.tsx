import React, { useState } from 'react';

interface Step1Props {
  onNext: (ken: string) => void;
  isLoading: boolean;
  error: string | null;
}

const Step1KenInput: React.FC<Step1Props> = ({ onNext, isLoading, error }) => {
  const [ken, setKen] = useState('');

  const isValid = /^\d{8}$/.test(ken);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 8);
    setKen(value);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isValid && !isLoading) {
      onNext(ken);
    }
  };

  return (
    <div className="max-w-md mx-auto">
      <h2 className="text-xl font-bold text-gray-800 mb-2">Enter KEN Number</h2>
      <p className="text-gray-600 mb-6">
        Enter the 8-digit KEN number to identify the device.
      </p>

      <form onSubmit={handleSubmit}>
        <div className="mb-4">
          <label htmlFor="ken-input" className="block text-sm font-medium text-gray-700 mb-1">
            KEN Number
          </label>
          <input
            id="ken-input"
            type="text"
            inputMode="numeric"
            pattern="\d*"
            maxLength={8}
            value={ken}
            onChange={handleChange}
            placeholder="Enter 8-digit KEN"
            className={`w-full px-4 py-3 text-lg border rounded-lg focus:outline-none focus:ring-2
              ${error ? 'border-red-500 focus:ring-red-200' : 'border-gray-300 focus:ring-blue-200 focus:border-blue-500'}
            `}
            disabled={isLoading}
            autoFocus
            aria-describedby="ken-help ken-error"
          />
          <p id="ken-help" className="mt-1 text-sm text-gray-500">
            {ken.length}/8 digits
          </p>
        </div>

        {/* Inline validation message */}
        {ken.length > 0 && !isValid && (
          <p className="mb-4 text-sm text-amber-600" role="alert">
            KEN must be exactly 8 digits
          </p>
        )}

        {/* API error message */}
        {error && (
          <div id="ken-error" className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg" role="alert">
            <p className="text-sm text-red-700 flex items-center">
              <span className="mr-2">⚠️</span>
              {error}
            </p>
          </div>
        )}

        <button
          type="submit"
          disabled={!isValid || isLoading}
          className={`w-full py-3 px-6 text-lg font-semibold rounded-lg transition-colors min-h-[44px]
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
              Looking up...
            </span>
          ) : (
            'Next'
          )}
        </button>
      </form>
    </div>
  );
};

export default Step1KenInput;
