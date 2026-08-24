import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';

interface BarcodeScannerProps {
  onScanResult: (result: string) => void;
  onClose: () => void;
}

const BarcodeScanner: React.FC<BarcodeScannerProps> = ({ onScanResult, onClose }) => {
  const [error, setError] = useState<string | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scannerId = 'barcode-scanner-container';
    let scanner: Html5Qrcode | null = null;

    const startScanner = async () => {
      try {
        scanner = new Html5Qrcode(scannerId);
        scannerRef.current = scanner;

        await scanner.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: { width: 250, height: 100 },
          },
          (decodedText) => {
            // Extract only digits from scanned result
            const digits = decodedText.replace(/\D/g, '');
            onScanResult(digits);
            stopScanner();
          },
          () => {
            // Scan error (no code found in frame) - silent
          }
        );
      } catch (err: any) {
        if (err?.message?.includes('permission')) {
          setError('Camera access denied. Please enable camera permissions.');
        } else {
          setError('Unable to start camera. Please use manual input.');
        }
      }
    };

    const stopScanner = async () => {
      if (scanner && scanner.isScanning) {
        try {
          await scanner.stop();
        } catch {
          // Ignore stop errors
        }
      }
    };

    startScanner();

    return () => {
      stopScanner();
    };
  }, [onScanResult]);

  return (
    <div className="fixed inset-0 z-50 bg-black bg-opacity-75 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg w-full max-w-md overflow-hidden">
        <div className="p-4 border-b flex items-center justify-between">
          <h3 className="font-semibold text-gray-800">Scan SIM Barcode</h3>
          <button
            onClick={onClose}
            className="p-2 text-gray-500 hover:text-gray-700 min-w-[44px] min-h-[44px] flex items-center justify-center"
            aria-label="Close scanner"
          >
            ✕
          </button>
        </div>

        <div className="p-4">
          {error ? (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-center">
              <p className="text-red-700 mb-4">{error}</p>
              <button
                onClick={onClose}
                className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 min-h-[44px]"
              >
                Use Manual Input
              </button>
            </div>
          ) : (
            <>
              <div id="barcode-scanner-container" ref={containerRef} className="w-full" />
              <p className="mt-3 text-sm text-gray-500 text-center">
                Point camera at the SIM card barcode
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default BarcodeScanner;
