// ui-spec: design-system/dormio/pages/guard-screen.md
'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  ShieldCheck,
  QrCode,
  Camera,
  CheckCircle,
  XCircle,
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  User,
  Users,
  Clock,
  MapPin,
  RefreshCw,
  Search,
  Wifi,
  WifiOff,
  UserPlus,
  Key,
  Flashlight,
} from 'lucide-react';

const MOCK_SCANS = [
  {
    id: 'evt-1',
    residentName: 'Rahul Sharma',
    roomNumber: '204',
    direction: 'ENTRY',
    status: 'APPROVED',
    time: '09:15 PM',
    minutesLate: 0,
  },
  {
    id: 'evt-2',
    residentName: 'Amit Verma',
    roomNumber: '108',
    direction: 'EXIT',
    status: 'APPROVED',
    time: '08:45 PM',
    minutesLate: 0,
  },
  {
    id: 'evt-3',
    residentName: 'Priya Iyer',
    roomNumber: '312',
    direction: 'ENTRY',
    status: 'LATE',
    time: '10:24 PM',
    minutesLate: 24,
  },
  {
    id: 'evt-4',
    residentName: 'Karan Patel',
    roomNumber: '401',
    direction: 'ENTRY',
    status: 'BLOCKED',
    time: '07:30 PM',
    minutesLate: 0,
  },
];

export default function GuardScanPage() {
  const [activeTab, setActiveTab] = useState('SCAN'); // SCAN, MANUAL, VISITOR, WALK_IN, LOG
  const [direction, setDirection] = useState('ENTRY'); // ENTRY, EXIT
  const [isTorchOn, setIsTorchOn] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(true);
  const [scannedResult, setScannedResult] = useState(null);
  const [manualInput, setManualInput] = useState('');
  const [visitorCode, setVisitorCode] = useState('');
  const [isOnline, setIsOnline] = useState(true);
  const [offlineQueue, setOfflineQueue] = useState([]);
  const [syncingQueue, setSyncingQueue] = useState(false);
  const [recentScans, setRecentScans] = useState(MOCK_SCANS);

  // Walk-in form state
  const [walkInForm, setWalkInForm] = useState({
    visitorName: '',
    visitorPhone: '',
    purpose: '',
    idProofType: 'AADHAAR',
    roomNumber: '',
  });

  // Track online/offline status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Load offline queue from localStorage if available
    try {
      const stored = localStorage.getItem('DORMIO_GUARD_OFFLINE_QUEUE');
      if (stored) {
        setOfflineQueue(JSON.parse(stored));
      }
    } catch {
      // Local storage disabled or SSR
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const queueOfflineScan = (event) => {
    const updated = [event, ...offlineQueue];
    setOfflineQueue(updated);
    try {
      localStorage.setItem('DORMIO_GUARD_OFFLINE_QUEUE', JSON.stringify(updated));
    } catch {
      // Ignore storage errors
    }
  };

  const handleSyncOfflineQueue = () => {
    if (offlineQueue.length === 0) return;
    setSyncingQueue(true);
    setTimeout(() => {
      setSyncingQueue(false);
      setOfflineQueue([]);
      try {
        localStorage.removeItem('DORMIO_GUARD_OFFLINE_QUEUE');
      } catch {
        // Ignore storage errors
      }
    }, 1200);
  };

  const processResidentScan = (tokenOrCode, roomNumber = '204', name = 'Rahul Sharma') => {
    const now = new Date();
    const isPastCurfew = direction === 'ENTRY' && now.getHours() >= 22;
    const minutesLate = isPastCurfew ? 25 : 0;
    const isBlocked = tokenOrCode?.includes('BLOCKED');

    let verdict = 'APPROVED';
    if (isBlocked) verdict = 'BLOCKED';
    else if (isPastCurfew) verdict = 'LATE';

    const result = {
      id: `evt-${Date.now()}`,
      residentName: name,
      roomNumber,
      direction,
      status: verdict,
      minutesLate,
      time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setScannedResult(result);
    setRecentScans((prev) => [result, ...prev.slice(0, 15)]);

    if (!isOnline) {
      queueOfflineScan({
        ...result,
        idempotencyKey: `idemp-${Date.now()}-${Math.random().toString(36).substring(7)}`,
      });
    }
  };

  const handleManualScanSubmit = (e) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    processResidentScan(manualInput, manualInput, `Resident (${manualInput})`);
    setManualInput('');
  };

  const handleVisitorVerifySubmit = (e) => {
    e.preventDefault();
    if (!visitorCode.trim()) return;
    const now = new Date();
    const result = {
      id: `vis-${Date.now()}`,
      residentName: `Visitor: Anil Mehta (Host: Room 302)`,
      roomNumber: '302',
      direction,
      status: 'APPROVED',
      minutesLate: 0,
      time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isVisitor: true,
    };
    setScannedResult(result);
    setRecentScans((prev) => [result, ...prev.slice(0, 15)]);
    setVisitorCode('');
  };

  const handleWalkInSubmit = (e) => {
    e.preventDefault();
    if (!walkInForm.visitorName || !walkInForm.visitorPhone) return;
    const now = new Date();
    const result = {
      id: `walk-${Date.now()}`,
      residentName: `Walk-in: ${walkInForm.visitorName} (${walkInForm.idProofType})`,
      roomNumber: walkInForm.roomNumber || 'N/A',
      direction: 'ENTRY',
      status: 'APPROVED',
      minutesLate: 0,
      time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isVisitor: true,
    };
    setScannedResult(result);
    setRecentScans((prev) => [result, ...prev.slice(0, 15)]);
    setWalkInForm({
      visitorName: '',
      visitorPhone: '',
      purpose: '',
      idProofType: 'AADHAAR',
      roomNumber: '',
    });
    setActiveTab('SCAN');
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Top Console Bar */}
      <header className="bg-card border-b border-border px-4 py-3 sticky top-0 z-40 shadow-sm">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-security/15 text-security flex items-center justify-center font-bold">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-heading font-bold text-base sm:text-lg text-foreground">
                  Gate Console
                </h1>
                <span className="text-xs px-2 py-0.5 rounded-full bg-security/10 text-security font-semibold">
                  Main Gate 1
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Sunshine Boys Hostel · Guard: Ramesh Kumar
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Online / Offline Status Badge */}
            {isOnline ? (
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                <Wifi className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Online</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-300">
                <WifiOff className="w-3.5 h-3.5" />
                <span>Offline</span>
              </div>
            )}

            {/* Offline Queue Badge */}
            {offlineQueue.length > 0 && (
              <button
                type="button"
                onClick={handleSyncOfflineQueue}
                disabled={syncingQueue || !isOnline}
                className="flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
              >
                <RefreshCw className={`w-3 h-3 ${syncingQueue ? 'animate-spin' : ''}`} />
                <span>{offlineQueue.length} queued</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-4 space-y-4">
        {/* Direction Selector (ENTRY vs EXIT) - Giant Tactile Toggle */}
        <div className="grid grid-cols-2 gap-2 bg-muted p-1.5 rounded-2xl border border-border">
          <button
            type="button"
            onClick={() => {
              setDirection('ENTRY');
              setScannedResult(null);
            }}
            className={`h-14 rounded-xl flex items-center justify-center gap-2 font-bold text-base transition-all ${
              direction === 'ENTRY'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <ArrowRight className="w-5 h-5" />
            <span>RESIDENT ENTRY</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setDirection('EXIT');
              setScannedResult(null);
            }}
            className={`h-14 rounded-xl flex items-center justify-center gap-2 font-bold text-base transition-all ${
              direction === 'EXIT'
                ? 'bg-security text-white shadow-md'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <ArrowLeft className="w-5 h-5" />
            <span>RESIDENT EXIT</span>
          </button>
        </div>

        {/* Tab Controls Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          <button
            type="button"
            onClick={() => setActiveTab('SCAN')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              activeTab === 'SCAN'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-card border border-border text-foreground hover:bg-muted'
            }`}
          >
            <QrCode className="w-4 h-4" />
            <span>Live QR Scanner</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('MANUAL')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              activeTab === 'MANUAL'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-card border border-border text-foreground hover:bg-muted'
            }`}
          >
            <Key className="w-4 h-4" />
            <span>Manual Room Entry</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('VISITOR')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              activeTab === 'VISITOR'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-card border border-border text-foreground hover:bg-muted'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Pre-Reg Visitor</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('WALK_IN')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              activeTab === 'WALK_IN'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-card border border-border text-foreground hover:bg-muted'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            <span>Walk-In Visitor</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('LOG')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              activeTab === 'LOG'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-card border border-border text-foreground hover:bg-muted'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Gate Feed ({recentScans.length})</span>
          </button>
        </div>

        {/* Giant Status Alert Banner (Shown immediately after scan) */}
        {scannedResult && (
          <div
            className={`p-5 rounded-2xl border-2 shadow-lg transition-all animate-in fade-in slide-in-from-top-2 duration-200 ${
              scannedResult.status === 'APPROVED'
                ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                : scannedResult.status === 'LATE'
                  ? 'bg-amber-50 border-amber-500 text-amber-950'
                  : 'bg-destructive/10 border-destructive text-destructive'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div
                  className={`w-14 h-14 rounded-2xl flex items-center justify-center text-white font-bold shrink-0 shadow-sm ${
                    scannedResult.status === 'APPROVED'
                      ? 'bg-emerald-600'
                      : scannedResult.status === 'LATE'
                        ? 'bg-amber-600'
                        : 'bg-destructive'
                  }`}
                >
                  {scannedResult.status === 'APPROVED' ? (
                    <CheckCircle className="w-8 h-8" />
                  ) : scannedResult.status === 'LATE' ? (
                    <AlertTriangle className="w-8 h-8" />
                  ) : (
                    <XCircle className="w-8 h-8" />
                  )}
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-heading font-black text-xl sm:text-2xl tracking-wide uppercase">
                      {scannedResult.status === 'APPROVED'
                        ? `${scannedResult.direction} APPROVED`
                        : scannedResult.status === 'LATE'
                          ? `⚠️ LATE ${scannedResult.direction} (${scannedResult.minutesLate}M LATE)`
                          : `⛔ ACCESS BLOCKED`}
                    </span>
                  </div>

                  <div className="text-sm font-bold flex items-center gap-3">
                    <span className="text-base">{scannedResult.residentName}</span>
                    <span className="px-2 py-0.5 rounded-lg bg-card/80 border border-border text-xs font-mono">
                      Room {scannedResult.roomNumber}
                    </span>
                    <span className="text-xs text-muted-foreground font-normal">
                      {scannedResult.time}
                    </span>
                  </div>

                  {scannedResult.status === 'LATE' && (
                    <p className="text-xs font-semibold text-amber-900">
                      Curfew threshold breached (10:00 PM). Automatic notification dispatched to
                      warden & registered guardian.
                    </p>
                  )}
                  {scannedResult.status === 'BLOCKED' && (
                    <p className="text-xs font-semibold text-destructive">
                      Resident stay is suspended or dues pending. Escort to warden office.
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setScannedResult(null)}
                className="h-12 px-6 rounded-xl bg-card border border-border hover:bg-muted font-bold text-sm text-foreground transition-colors shrink-0 shadow-sm"
              >
                Clear / Next Scan
              </button>
            </div>
          </div>
        )}

        {/* Tab 1: Live QR Scanner Viewfinder */}
        {activeTab === 'SCAN' && (
          <div className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
              <div>
                <h2 className="font-heading font-bold text-base text-foreground">
                  Viewfinder Scanner
                </h2>
                <p className="text-xs text-muted-foreground">
                  Position resident rotating QR token inside square reticle. Scans process in under
                  1 second.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsTorchOn(!isTorchOn)}
                  className={`h-10 px-3.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors ${
                    isTorchOn
                      ? 'bg-amber-100 border-amber-300 text-amber-900'
                      : 'bg-card border-border text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Flashlight className="w-4 h-4" />
                  <span>{isTorchOn ? 'Torch On' : 'Torch Off'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsCameraActive(!isCameraActive)}
                  className="h-10 px-3.5 rounded-xl border border-border bg-card hover:bg-muted text-xs font-bold flex items-center gap-1.5 transition-colors"
                >
                  <Camera className="w-4 h-4 text-primary" />
                  <span>{isCameraActive ? 'Active' : 'Paused'}</span>
                </button>
              </div>
            </div>

            {/* Viewfinder Target Box */}
            <div className="relative max-w-sm mx-auto aspect-square bg-muted rounded-2xl border-2 border-dashed border-primary/50 flex flex-col items-center justify-center p-6 text-center space-y-4 overflow-hidden shadow-inner">
              {/* Corner targeting brackets */}
              <div className="absolute top-4 left-4 w-6 h-6 border-t-4 border-l-4 border-primary rounded-tl-lg" />
              <div className="absolute top-4 right-4 w-6 h-6 border-t-4 border-r-4 border-primary rounded-tr-lg" />
              <div className="absolute bottom-4 left-4 w-6 h-6 border-b-4 border-l-4 border-primary rounded-bl-lg" />
              <div className="absolute bottom-4 right-4 w-6 h-6 border-b-4 border-r-4 border-primary rounded-br-lg" />

              <div className="w-20 h-20 rounded-2xl bg-card border border-border flex items-center justify-center text-primary shadow-sm">
                <QrCode className="w-12 h-12" />
              </div>

              <div className="space-y-1">
                <p className="text-xs font-bold text-foreground">Align Pass Code Inside Box</p>
                <p className="text-xs text-muted-foreground">
                  Or test simulated scans using the buttons below:
                </p>
              </div>

              {/* Demo Action Buttons to test full scan verdicts */}
              <div className="grid grid-cols-3 gap-2 w-full pt-2">
                <button
                  type="button"
                  onClick={() => processResidentScan('TOKEN-OK-1', '204', 'Rahul Sharma')}
                  className="py-2 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:opacity-90 shadow-sm"
                >
                  Test Pass
                </button>
                <button
                  type="button"
                  onClick={() => processResidentScan('TOKEN-LATE-1', '312', 'Priya Iyer')}
                  className="py-2 bg-amber-600 text-white rounded-lg text-xs font-bold hover:opacity-90 shadow-sm"
                >
                  Test Late
                </button>
                <button
                  type="button"
                  onClick={() => processResidentScan('TOKEN-BLOCKED-1', '401', 'Karan Patel')}
                  className="py-2 bg-destructive text-white rounded-lg text-xs font-bold hover:opacity-90 shadow-sm"
                >
                  Test Block
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Manual Room Search Entry */}
        {activeTab === 'MANUAL' && (
          <div className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-6">
            <div>
              <h2 className="font-heading font-bold text-base text-foreground">
                Manual Gate Verification
              </h2>
              <p className="text-xs text-muted-foreground">
                Use when resident phone is uncharged or camera cannot read the screen.
              </p>
            </div>

            <form onSubmit={handleManualScanSubmit} className="space-y-4 max-w-md">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground uppercase tracking-wider">
                  Room Number or Resident Name
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={manualInput}
                    onChange={(e) => setManualInput(e.target.value)}
                    placeholder="e.g. 204 or Rahul Sharma"
                    className="w-full h-14 pl-12 pr-4 bg-background border border-border rounded-xl text-base font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                  <Search className="w-5 h-5 text-muted-foreground absolute left-4 top-4.5" />
                </div>
              </div>

              <button
                type="submit"
                disabled={!manualInput.trim()}
                className="w-full h-14 bg-primary text-primary-foreground font-bold text-base rounded-xl hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                Log {direction} for Room
              </button>
            </form>
          </div>
        )}

        {/* Tab 3: Pre-Registered Visitor Pass Code Verification */}
        {activeTab === 'VISITOR' && (
          <div className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-6">
            <div>
              <h2 className="font-heading font-bold text-base text-foreground">
                Verify Visitor Gate Pass
              </h2>
              <p className="text-xs text-muted-foreground">
                Enter the 6-character pass code pre-registered by resident from their My Stay hub.
              </p>
            </div>

            <form onSubmit={handleVisitorVerifySubmit} className="space-y-4 max-w-md">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground uppercase tracking-wider">
                  Visitor Pass Code
                </label>
                <input
                  type="text"
                  value={visitorCode}
                  onChange={(e) => setVisitorCode(e.target.value.toUpperCase())}
                  placeholder="e.g. VIS-9281"
                  className="w-full h-14 px-4 bg-background border border-border rounded-xl text-lg font-mono font-bold tracking-widest text-center uppercase focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <button
                type="submit"
                disabled={!visitorCode.trim()}
                className="w-full h-14 bg-primary text-primary-foreground font-bold text-base rounded-xl hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                Verify & Admit Visitor
              </button>
            </form>
          </div>
        )}

        {/* Tab 4: Walk-in Visitor Registration */}
        {activeTab === 'WALK_IN' && (
          <div className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-6">
            <div>
              <h2 className="font-heading font-bold text-base text-foreground">
                Log Walk-In Visitor
              </h2>
              <p className="text-xs text-muted-foreground">
                Direct walk-in visitor registration with ID document proof.
              </p>
            </div>

            <form onSubmit={handleWalkInSubmit} className="space-y-4 max-w-lg">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">Visitor Name</label>
                  <input
                    type="text"
                    required
                    value={walkInForm.visitorName}
                    onChange={(e) => setWalkInForm({ ...walkInForm, visitorName: e.target.value })}
                    placeholder="Full name"
                    className="w-full h-12 px-3.5 bg-background border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">Phone Number</label>
                  <input
                    type="tel"
                    required
                    value={walkInForm.visitorPhone}
                    onChange={(e) => setWalkInForm({ ...walkInForm, visitorPhone: e.target.value })}
                    placeholder="10-digit mobile"
                    className="w-full h-12 px-3.5 bg-background border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">Resident Room Number</label>
                  <input
                    type="text"
                    value={walkInForm.roomNumber}
                    onChange={(e) => setWalkInForm({ ...walkInForm, roomNumber: e.target.value })}
                    placeholder="e.g. 204"
                    className="w-full h-12 px-3.5 bg-background border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">ID Proof Type</label>
                  <select
                    value={walkInForm.idProofType}
                    onChange={(e) => setWalkInForm({ ...walkInForm, idProofType: e.target.value })}
                    className="w-full h-12 px-3 bg-background border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                  >
                    <option value="AADHAAR">Aadhaar Card</option>
                    <option value="DRIVING_LICENSE">Driving License</option>
                    <option value="COLLEGE_ID">College / Org ID</option>
                    <option value="OTHER">Other Govt ID</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">Purpose of Visit</label>
                <input
                  type="text"
                  required
                  value={walkInForm.purpose}
                  onChange={(e) => setWalkInForm({ ...walkInForm, purpose: e.target.value })}
                  placeholder="e.g. Meeting resident / Parents delivery"
                  className="w-full h-12 px-3.5 bg-background border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <button
                type="submit"
                className="w-full h-14 bg-primary text-primary-foreground font-bold text-base rounded-xl hover:opacity-90 transition-opacity"
              >
                Log Visitor Check-In
              </button>
            </form>
          </div>
        )}

        {/* Tab 5: Real-Time Gate Log Feed */}
        {activeTab === 'LOG' && (
          <div className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h2 className="font-heading font-bold text-base text-foreground">
                Recent Scans Feed ({recentScans.length})
              </h2>
              <span className="text-xs text-muted-foreground">Automated timestamped ledger</span>
            </div>

            <div className="space-y-2.5">
              {recentScans.map((scan) => (
                <div
                  key={scan.id}
                  className="flex items-center justify-between p-3.5 bg-muted/40 border border-border rounded-xl text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`px-2 py-0.5 rounded-md font-bold uppercase ${
                        scan.direction === 'ENTRY'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-security/15 text-security'
                      }`}
                    >
                      {scan.direction}
                    </span>

                    <div>
                      <div className="font-bold text-foreground text-sm">{scan.residentName}</div>
                      <div className="text-muted-foreground">Room {scan.roomNumber}</div>
                    </div>
                  </div>

                  <div className="text-right space-y-1">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-md font-bold text-xs ${
                        scan.status === 'APPROVED'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : scan.status === 'LATE'
                            ? 'bg-amber-50 text-amber-800 border border-amber-300'
                            : 'bg-destructive/10 text-destructive border border-destructive/20'
                      }`}
                    >
                      {scan.status}
                      {scan.minutesLate > 0 ? ` (${scan.minutesLate}m)` : ''}
                    </span>
                    <div className="text-muted-foreground">{scan.time}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
