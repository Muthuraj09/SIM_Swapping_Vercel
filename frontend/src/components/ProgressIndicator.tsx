import React from 'react';

interface ProgressIndicatorProps {
  currentStep: number;
  totalSteps: number;
  stepLabels: string[];
  onStepClick?: (step: number) => void;
}

const ProgressIndicator: React.FC<ProgressIndicatorProps> = ({
  currentStep,
  totalSteps,
  stepLabels,
  onStepClick,
}) => {
  const handleClick = (stepNumber: number) => {
    // Only allow clicking on completed steps (go back)
    if (stepNumber < currentStep && onStepClick) {
      onStepClick(stepNumber);
    }
  };

  return (
    <div className="w-full mb-8">
      {/* Mobile: Simple text indicator */}
      <div className="block sm:hidden text-center mb-4">
        <span className="text-sm font-medium text-gray-600">
          Step {currentStep} of {totalSteps}
        </span>
        <p className="text-lg font-semibold text-blue-700">{stepLabels[currentStep - 1]}</p>
        {/* Mobile step dots */}
        <div className="flex justify-center gap-2 mt-2">
          {stepLabels.map((_, index) => {
            const stepNumber = index + 1;
            const isCompleted = stepNumber < currentStep;
            const isCurrent = stepNumber === currentStep;
            return (
              <button
                key={stepNumber}
                onClick={() => handleClick(stepNumber)}
                disabled={stepNumber >= currentStep}
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors
                  ${isCompleted ? 'bg-green-500 text-white cursor-pointer hover:bg-green-600' : ''}
                  ${isCurrent ? 'bg-blue-600 text-white' : ''}
                  ${stepNumber > currentStep ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : ''}
                `}
                aria-label={`Step ${stepNumber}: ${stepLabels[index]}${isCompleted ? ' (click to go back)' : ''}`}
              >
                {isCompleted ? '✓' : stepNumber}
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop: Full step bar */}
      <div className="hidden sm:flex items-center justify-between">
        {stepLabels.map((label, index) => {
          const stepNumber = index + 1;
          const isCompleted = stepNumber < currentStep;
          const isCurrent = stepNumber === currentStep;
          const isFuture = stepNumber > currentStep;
          const isClickable = isCompleted && onStepClick;

          return (
            <React.Fragment key={stepNumber}>
              <div className="flex flex-col items-center">
                <button
                  onClick={() => handleClick(stepNumber)}
                  disabled={!isClickable}
                  className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-colors
                    ${isCompleted ? 'bg-green-500 text-white cursor-pointer hover:bg-green-600 hover:ring-2 hover:ring-green-200' : ''}
                    ${isCurrent ? 'bg-blue-600 text-white ring-4 ring-blue-200' : ''}
                    ${isFuture ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : ''}
                  `}
                  aria-label={`Step ${stepNumber}: ${label}${isCompleted ? ' (click to go back)' : isCurrent ? ' (current)' : ''}`}
                >
                  {isCompleted ? '✓' : stepNumber}
                </button>
                <span
                  className={`mt-2 text-xs text-center max-w-[80px]
                    ${isCompleted && isClickable ? 'font-medium text-green-700 cursor-pointer' : ''}
                    ${isCurrent ? 'font-semibold text-blue-700' : ''}
                    ${isFuture ? 'text-gray-500' : ''}
                  `}
                >
                  {label}
                </span>
              </div>
              {stepNumber < totalSteps && (
                <div
                  className={`flex-1 h-1 mx-2 rounded
                    ${stepNumber < currentStep ? 'bg-green-500' : 'bg-gray-200'}
                  `}
                  aria-hidden="true"
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

export default ProgressIndicator;
