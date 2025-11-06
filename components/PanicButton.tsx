"use client";

import { useEffect, useMemo, useRef, useState } from 'react';

export type Incident = {
  id: string;
  createdAt: string; // ISO string
  acknowledgedAt?: string; // ISO string
  note?: string;
  location?: {
    lat: number;
    lng: number;
    accuracy?: number;
  };
};

const STORAGE_KEY = 'dha-panic-incidents-v1';

function loadIncidents(): Incident[] {
  if (typeof window === 'undefined') return [];
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as Incident[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveIncidents(incidents: Incident[]) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(incidents));
}

function useIncidents() {
  const [incidents, setIncidents] = useState<Incident[]>([]);

  useEffect(() => {
    setIncidents(loadIncidents());
  }, []);

  useEffect(() => {
    saveIncidents(incidents);
  }, [incidents]);

  // Cross-tab sync via storage events
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setIncidents(loadIncidents());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  return { incidents, setIncidents } as const;
}

export default function PanicButton() {
  const { incidents, setIncidents } = useIncidents();
  const [requestingLocation, setRequestingLocation] = useState(false);
  const activeIncident = useMemo(
    () => incidents.find((i) => !i.acknowledgedAt),
    [incidents]
  );

  const audioRef = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    audioRef.current = new Audio(
      'data:audio/mp3;base64,//uQZAAAAAAAAAAAAAAAAAAAAAAAWGluZwAAAA8AAAACAAACcQCAAAACAAACcQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'
    );
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'p') {
        e.preventDefault();
        triggerPanic();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incidents]);

  function playTone() {
    try {
      audioRef.current?.play().catch(() => {});
    } catch {}
  }

  function triggerPanic() {
    if (activeIncident) return; // already active
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();

    const newIncident: Incident = { id, createdAt };

    // Try to capture location non-blocking
    if (navigator.geolocation) {
      setRequestingLocation(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setRequestingLocation(false);
          const { latitude: lat, longitude: lng, accuracy } = pos.coords;
          setIncidents((prev) =>
            prev.map((i) => (i.id === id ? { ...i, location: { lat, lng, accuracy } } : i))
          );
        },
        () => setRequestingLocation(false),
        { enableHighAccuracy: true, maximumAge: 10_000, timeout: 7_000 }
      );
    }

    setIncidents((prev) => [newIncident, ...prev]);
    playTone();
  }

  function acknowledgeIncident() {
    if (!activeIncident) return;
    const acknowledgedAt = new Date().toISOString();
    setIncidents((prev) =>
      prev.map((i) => (i.id === activeIncident.id ? { ...i, acknowledgedAt } : i))
    );
  }

  function clearHistory() {
    if (!confirm('Clear all stored incidents on this device?')) return;
    setIncidents([]);
  }

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
      <div className="md:col-span-2">
        <div className="card relative overflow-hidden">
          {activeIncident && (
            <div className="absolute inset-0 -z-0 animate-pulse bg-red-50" aria-hidden />
          )}
          <div className="relative z-10 flex flex-col items-center gap-4 py-8">
            <button
              onClick={triggerPanic}
              disabled={!!activeIncident}
              className={`h-48 w-48 rounded-full text-xl font-bold text-white shadow-lg focus:ring-4 ${
                activeIncident
                  ? 'bg-gray-300 cursor-not-allowed'
                  : 'bg-dha-accent hover:bg-red-600'
              }`}
              aria-pressed={!!activeIncident}
              aria-label="Trigger panic alert"
            >
              {activeIncident ? 'ACTIVE' : 'PANIC'}
            </button>
            <div className="text-center">
              <p className="muted">
                Press the button or hit <span className="font-semibold">P</span> to trigger
              </p>
              {requestingLocation && (
                <p className="text-xs text-gray-500">Acquiring location?</p>
              )}
            </div>
            <div className="flex gap-3">
              <button
                onClick={acknowledgeIncident}
                disabled={!activeIncident}
                className="btn-primary px-4 py-2"
              >
                Acknowledge
              </button>
              <button onClick={clearHistory} className="btn-outline px-4 py-2">
                Clear History
              </button>
            </div>
          </div>
        </div>
        <div className="mt-6 card">
          <h2 className="h2 mb-2">Usage Tips</h2>
          <ul className="list-disc pl-6 text-sm text-gray-600">
            <li>Panic button disables while an active incident is open.</li>
            <li>Use Acknowledge to close the active incident.</li>
            <li>Incidents are stored locally on this device.</li>
            <li>Open in multiple tabs to see cross-tab sync.</li>
          </ul>
        </div>
      </div>
      <aside className="space-y-6">
        <div className="card">
          <h2 className="h2 mb-4">Incident Timeline</h2>
          <ul className="space-y-3">
            {incidents.length === 0 && (
              <li className="muted">No incidents recorded yet.</li>
            )}
            {incidents.map((i) => (
              <li key={i.id} className="rounded-lg border border-gray-200 p-3">
                <div className="flex items-center justify-between">
                  <span className="font-medium">{new Date(i.createdAt).toLocaleString()}</span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs ${
                      i.acknowledgedAt ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${i.acknowledgedAt ? 'bg-green-600' : 'bg-red-600'}`} />
                    {i.acknowledgedAt ? 'Closed' : 'Active'}
                  </span>
                </div>
                {i.location && (
                  <p className="mt-1 text-xs text-gray-600">
                    Location: {i.location.lat.toFixed(5)}, {i.location.lng.toFixed(5)}
                    {typeof i.location.accuracy === 'number' && ` ? ?${Math.round(i.location.accuracy)}m`}
                  </p>
                )}
                {i.acknowledgedAt && (
                  <p className="mt-1 text-xs text-gray-600">
                    Acknowledged: {new Date(i.acknowledgedAt).toLocaleString()}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>
        <div className="card">
          <h2 className="h2 mb-2">System</h2>
          <dl className="space-y-1 text-sm">
            <div className="flex justify-between"><dt className="text-gray-500">Local incidents</dt><dd>{incidents.length}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Active</dt><dd>{incidents.filter(i => !i.acknowledgedAt).length}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Browser</dt><dd>{typeof navigator !== 'undefined' ? navigator.userAgent : ''}</dd></div>
          </dl>
        </div>
      </aside>
    </div>
  );
}
