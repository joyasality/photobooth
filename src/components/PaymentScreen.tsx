import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, CheckCircle2, QrCode, Ticket, ShieldCheck, RefreshCw, ScanLine, Camera, CameraOff } from 'lucide-react';
import QRCode from 'qrcode';
import { sound } from '../utils/sound';
import { PhotoboothConfig } from '../types';

interface PaymentScreenProps {
  config: PhotoboothConfig;
  onPaymentSuccess: (usedVoucherCode?: string) => void;
  onBack: () => void;
}

export const PaymentScreen: React.FC<PaymentScreenProps> = ({
  config,
  onPaymentSuccess,
  onBack
}) => {
  const mode = config.activationMode || (config.requirePayment ? 'qris' : 'barcode');

  const [qrUrl, setQrUrl] = useState<string>('');
  const [voucherCode, setVoucherCode] = useState('');
  const [voucherError, setVoucherError] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [countdown, setCountdown] = useState(180);

  // Camera barcode scanner state
  const [isCameraScanning, setIsCameraScanning] = useState(false);
  const [cameraScanError, setCameraScanError] = useState('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-focus input for USB Barcode Scanner
  useEffect(() => {
    if (mode === 'barcode') {
      inputRef.current?.focus();
    }
  }, [mode]);

  // Generate dynamic QRIS barcode if in QRIS mode
  useEffect(() => {
    if (mode === 'qris') {
      const qrisPayload = `00020101021226680016ID.CO.QRIS.WWW01189360091800000000000215ID10200000000000303UME51440014ID.GOV.BCA.WWW0215000000000000000520458125303360540${config.price}.005802ID5910SNAPBOOTH6007JAKARTA62070703A016304`;
      QRCode.toDataURL(qrisPayload, {
        width: 280,
        margin: 2,
        color: {
          dark: '#18181b',
          light: '#ffffff'
        }
      }).then(setQrUrl).catch(() => {});
    }

    // Countdown timer
    const interval = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(interval);
          onBack();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [config.price, mode, onBack]);

  // Stop camera scanner on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
      }
    };
  }, []);

  const validateAndActivate = (rawCode: string) => {
    const cleanCode = rawCode.trim().toUpperCase();
    if (!cleanCode) return;

    // 1. Check against generated vouchers in config
    const vouchers = config.vouchers || [];
    const matchedVoucher = vouchers.find(v => v.code.toUpperCase() === cleanCode);

    if (matchedVoucher) {
      if (matchedVoucher.used) {
        sound.playBeep(300);
        setVoucherError(`Tiket ${cleanCode} sudah pernah digunakan!`);
        setVoucherCode('');
        return;
      }
      // Valid unused ticket!
      sound.playSuccess();
      setIsProcessing(true);
      setTimeout(() => {
        onPaymentSuccess(matchedVoucher.code);
      }, 700);
      return;
    }

    // 2. Fallback demo codes
    if (cleanCode === 'FREE' || cleanCode === 'VIP' || cleanCode === 'DEMO') {
      sound.playSuccess();
      setIsProcessing(true);
      setTimeout(() => {
        onPaymentSuccess();
      }, 700);
      return;
    }

    sound.playBeep(300);
    setVoucherError('Barcode / Kode tiket tidak terdaftar atau salah.');
    setVoucherCode('');
  };

  const handleVoucherSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setVoucherError('');
    validateAndActivate(voucherCode);
  };

  const startCameraScanner = async () => {
    setCameraScanError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      streamRef.current = stream;
      setIsCameraScanning(true);

      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 100);

      // Use native BarcodeDetector if supported
      if ('BarcodeDetector' in window) {
        const BarcodeDetectorClass = (window as unknown as { BarcodeDetector: new (opts: { formats: string[] }) => { detect: (img: HTMLVideoElement) => Promise<{ rawValue: string }[]> } }).BarcodeDetector;
        const detector = new BarcodeDetectorClass({
          formats: ['qr_code', 'code_128', 'code_39', 'ean_13']
        });

        const scanLoop = setInterval(async () => {
          if (!videoRef.current || !streamRef.current) {
            clearInterval(scanLoop);
            return;
          }
          try {
            const barcodes = await detector.detect(videoRef.current);
            if (barcodes.length > 0 && barcodes[0].rawValue) {
              clearInterval(scanLoop);
              stopCameraScanner();
              validateAndActivate(barcodes[0].rawValue);
            }
          } catch {
            // ignore frame error
          }
        }, 400);
      } else {
        setCameraScanError('Browser ini tidak mendukung auto-scan kamera. Gunakan USB Barcode Scanner atau ketik kode manual.');
      }
    } catch {
      setCameraScanError('Tidak dapat mengakses kamera untuk scan barcode.');
    }
  };

  const stopCameraScanner = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    setIsCameraScanning(false);
  };

  const handleSimulatePayment = () => {
    sound.playClick();
    setIsProcessing(true);
    setTimeout(() => {
      sound.playSuccess();
      onPaymentSuccess();
    }, 1000);
  };

  const minutes = Math.floor(countdown / 60);
  const seconds = countdown % 60;

  return (
    <div className="flex-1 flex flex-col justify-between p-3 sm:p-6 max-w-4xl mx-auto w-full select-none overflow-y-auto">
      {/* Top bar */}
      <div className="flex items-center justify-between mb-2">
        <button
          onClick={() => {
            stopCameraScanner();
            sound.playClick();
            onBack();
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl bg-white/[0.06] hover:bg-white/10 text-neutral-300 text-xs sm:text-sm font-medium transition border border-white/10"
        >
          <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span>Kembali</span>
        </button>

        <div className="flex items-center gap-2 text-xs text-neutral-400 font-mono">
          <RefreshCw className="w-3 h-3 animate-spin text-emerald-400" />
          <span>Batas Waktu: {minutes}:{seconds < 10 ? `0${seconds}` : seconds}</span>
        </div>
      </div>

      {/* Main Content */}
      {mode === 'barcode' ? (
        <div className="my-auto py-4 flex flex-col items-center justify-center max-w-xl mx-auto w-full space-y-5">
          <div className="text-center space-y-2">
            <span className="px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-300 text-xs font-semibold tracking-wider uppercase border border-emerald-500/20">
              Aktivasi Tiket Barcode
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white font-heading">
              Scan Barcode untuk Mulai Foto
            </h2>
            <p className="text-xs sm:text-sm text-neutral-400 max-w-md mx-auto">
              Arahkan barcode tiket dari kasir ke alat scanner, atau masukkan kode tiket secara manual di bawah ini.
            </p>
          </div>

          {/* Scanner Visual / Camera Box */}
          <div className="w-full p-5 sm:p-6 rounded-3xl studio-card border border-white/10 space-y-4">
            {isCameraScanning ? (
              <div className="relative rounded-2xl overflow-hidden bg-black aspect-video border border-emerald-500/40">
                <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                <div className="absolute inset-0 border-2 border-emerald-400/50 m-6 rounded-xl pointer-events-none flex items-center justify-center">
                  <div className="w-full h-0.5 bg-emerald-400 animate-pulse shadow-[0_0_12px_#34d399]" />
                </div>
                <button
                  type="button"
                  onClick={stopCameraScanner}
                  className="absolute top-3 right-3 px-3 py-1.5 rounded-lg bg-black/80 text-white text-xs font-semibold flex items-center gap-1.5 border border-white/20"
                >
                  <CameraOff className="w-3.5 h-3.5" />
                  <span>Tutup Kamera</span>
                </button>
              </div>
            ) : (
              <div className="py-6 px-4 rounded-2xl bg-black/50 border border-dashed border-white/15 flex flex-col items-center justify-center text-center space-y-3">
                <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <ScanLine className="w-8 h-8 animate-pulse" />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">Siap Menerima Scan Barcode</p>
                  <p className="text-[11px] text-neutral-400 mt-0.5">
                    USB Barcode Scanner aktif otomatis • Atau gunakan kamera
                  </p>
                </div>
                <button
                  type="button"
                  onClick={startCameraScanner}
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold flex items-center gap-2 border border-white/10 transition"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Scan Pakai Kamera</span>
                </button>
              </div>
            )}

            {cameraScanError && (
              <p className="text-xs text-amber-400 text-center">{cameraScanError}</p>
            )}

            {/* Manual / USB Scanner Input */}
            <form onSubmit={handleVoucherSubmit} className="space-y-2.5">
              <label className="text-xs font-semibold text-neutral-300 flex items-center gap-1.5">
                <Ticket className="w-3.5 h-3.5 text-emerald-400" />
                <span>Kode Tiket / Hasil Scan Barcode</span>
              </label>
              <div className="flex gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={voucherCode}
                  onChange={(e) => {
                    setVoucherCode(e.target.value);
                    setVoucherError('');
                  }}
                  placeholder="Scan barcode atau ketik kode (contoh: SB-1024)"
                  className="flex-1 py-3 px-4 rounded-xl bg-black/80 border border-white/15 focus:border-emerald-400 focus:outline-none text-sm font-mono uppercase text-white tracking-wider"
                />
                <button
                  type="submit"
                  disabled={isProcessing || !voucherCode.trim()}
                  className="px-5 py-3 rounded-xl bg-white hover:bg-neutral-100 text-neutral-950 font-extrabold text-xs sm:text-sm transition disabled:opacity-40 shrink-0"
                >
                  {isProcessing ? 'Memuat...' : 'AKTIFKAN'}
                </button>
              </div>
              {voucherError && <p className="text-xs text-rose-400">{voucherError}</p>}
            </form>

            <div className="flex items-center gap-2 text-[11px] text-neutral-500 pt-1">
              <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>1 kode barcode berlaku untuk 1 sesi foto. Kode demo: <strong className="text-neutral-300">VIP</strong> atau <strong className="text-neutral-300">FREE</strong>.</span>
            </div>
          </div>
        </div>
      ) : (
        /* QRIS Payment Mode */
        <div className="my-auto py-2 sm:py-4 flex flex-col md:flex-row items-center justify-center gap-4 sm:gap-8">
          <div className="p-4 sm:p-6 bg-white rounded-2xl sm:rounded-3xl shadow-2xl flex flex-col items-center text-neutral-900 border border-neutral-200 max-w-[280px] sm:max-w-xs w-full shrink-0">
            <div className="flex items-center justify-between w-full border-b border-neutral-200 pb-2 mb-3">
              <span className="font-extrabold text-xs sm:text-sm tracking-tight text-neutral-800">QRIS RESMI</span>
              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-neutral-100 text-neutral-700">SEMUA E-WALLET</span>
            </div>

            {config.customQrisUrl ? (
              <img src={config.customQrisUrl} alt="Merchant QRIS Asli" className="w-48 h-48 sm:w-56 sm:h-56 rounded-xl object-contain shadow-inner" />
            ) : qrUrl ? (
              <img src={qrUrl} alt="QRIS Payment" className="w-48 h-48 sm:w-56 sm:h-56 rounded-xl shadow-inner" />
            ) : (
              <div className="w-48 h-48 sm:w-56 sm:h-56 bg-neutral-100 rounded-xl flex items-center justify-center">
                <QrCode className="w-12 h-12 text-neutral-300 animate-pulse" />
              </div>
            )}

            <div className="mt-3 text-center">
              <p className="text-[11px] text-neutral-500 font-medium">BCA, Mandiri, GoPay, OVO, ShopeePay, Dana, dll.</p>
            </div>
          </div>

          <div className="max-w-md w-full space-y-4 sm:space-y-5 text-left">
            <div>
              <span className="px-3 py-1 rounded-full bg-white/[0.06] text-neutral-300 text-xs font-semibold tracking-wider uppercase border border-white/10">
                Self-Service Payment
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-2 font-heading">
                {config.currency} {config.price.toLocaleString('id-ID')}
              </h2>
              <p className="text-xs sm:text-sm text-neutral-400 mt-1">
                Scan QRIS di samping menggunakan aplikasi m-Banking atau E-Wallet Anda.
              </p>
            </div>

            <button
              onClick={handleSimulatePayment}
              disabled={isProcessing}
              className="w-full py-3.5 px-6 rounded-xl bg-white hover:bg-neutral-100 text-neutral-950 font-extrabold text-sm shadow-xl transition flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{isProcessing ? 'Memverifikasi...' : 'Konfirmasi Pembayaran Berhasil'}</span>
            </button>

            <form onSubmit={handleVoucherSubmit} className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2">
              <label className="text-xs font-semibold text-neutral-300 flex items-center gap-1.5">
                <Ticket className="w-3.5 h-3.5 text-amber-400" />
                <span>Punya Kode Voucher / Tiket?</span>
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={voucherCode}
                  onChange={(e) => {
                    setVoucherCode(e.target.value);
                    setVoucherError('');
                  }}
                  placeholder="Masukkan kode (VIP / FREE)"
                  className="flex-1 py-2 px-3 rounded-lg bg-black/60 border border-white/10 text-xs uppercase text-white"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold"
                >
                  Pakai
                </button>
              </div>
              {voucherError && <p className="text-[11px] text-rose-400">{voucherError}</p>}
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
