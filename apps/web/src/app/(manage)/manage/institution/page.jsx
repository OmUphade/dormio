// ui-spec: design-system/dormio/pages/owner-dashboard.md
'use client';

import { useState, useEffect, Suspense } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

function InstitutionWorkspaceContent() {
  const [properties, setProperties] = useState([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState('');
  const [isInstitutionOnly, setIsInstitutionOnly] = useState(false);
  const [allotments, setAllotments] = useState([]);
  const [csvText, setCsvText] = useState(
    'fullName,email,phone,roomNumber,bedNumber,rollNumber\nAarav Sharma,aarav@campus.edu,+919811223344,A-101,Bed 1,CS-2026-042\nDiya Patel,diya@campus.edu,+919822334455,A-101,Bed 2,CS-2026-043'
  );
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const [message, setMessage] = useState('');

  // 1. Fetch properties
  useEffect(() => {
    async function loadProperties() {
      try {
        const res = await fetch('/api/v1/properties/my-properties');
        if (res.ok) {
          const data = await res.json();
          setProperties(data.properties || []);
          if (data.properties?.[0]?.id) {
            setSelectedPropertyId(data.properties[0].id);
            setIsInstitutionOnly(Boolean(data.properties[0].isInstitutionOnly));
          }
        }
      } catch (err) {
        console.error(err);
      }
    }
    loadProperties();
  }, []);

  // 2. Load allotments
  useEffect(() => {
    if (!selectedPropertyId) return;

    let isMounted = true;
    async function loadAllotments() {
      try {
        const res = await fetch(`/api/v1/institutions/${selectedPropertyId}/allotments`);
        if (res.ok) {
          const data = await res.json();
          if (isMounted) {
            setAllotments(data.allotments || []);
          }
        }
      } catch (err) {
        console.error(err);
      }
    }

    loadAllotments();
    return () => {
      isMounted = false;
    };
  }, [selectedPropertyId]);

  // Toggle private visibility
  const handleToggleVisibility = async (checked) => {
    setIsInstitutionOnly(checked);
    try {
      const res = await fetch(`/api/v1/institutions/${selectedPropertyId}/visibility`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isInstitutionOnly: checked }),
      });
      if (res.ok) {
        setMessage(
          checked
            ? 'Listing set to Private (Hidden from marketplace)'
            : 'Listing is now Publicly Discoverable'
        );
        setTimeout(() => setMessage(''), 3000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Bulk import
  const handleBulkImport = async () => {
    setImporting(true);
    setImportResult(null);

    try {
      const lines = csvText.trim().split('\n');
      if (lines.length < 2) {
        throw new Error('CSV must contain a header and at least one resident data row');
      }

      const headers = lines[0].split(',').map((h) => h.trim());
      const rows = [];

      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',').map((v) => v.trim());
        if (values.length >= 3) {
          const rowObj = {};
          headers.forEach((h, idx) => {
            rowObj[h] = values[idx] || '';
          });
          rows.push(rowObj);
        }
      }

      const res = await fetch(`/api/v1/institutions/${selectedPropertyId}/bulk-import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ residents: rows }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to import residents');
      }

      setImportResult(data);
      setMessage(`Successfully imported ${data.imported} residents!`);
      setTimeout(() => setMessage(''), 4000);

      // Refresh allotments
      const allotRes = await fetch(`/api/v1/institutions/${selectedPropertyId}/allotments`);
      if (allotRes.ok) {
        const allotData = await allotRes.json();
        setAllotments(allotData.allotments || []);
      }
    } catch (err) {
      alert(err.message);
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Institution Workspace
            </span>
            <h1 className="text-2xl font-heading font-bold text-foreground">
              Campus Hostel Management
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Bulk student allotment, private access, and institutional resident records.
            </p>
          </div>

          {properties.length > 0 && (
            <select
              value={selectedPropertyId}
              onChange={(e) => setSelectedPropertyId(e.target.value)}
              className="h-10 px-3 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
            >
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}
        </div>

        {message && (
          <div className="p-4 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-semibold border border-emerald-200">
            {message}
          </div>
        )}

        {/* Private Discovery Toggle */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <h2 className="text-sm font-heading font-bold text-foreground">
              Private Campus Hostel (Hidden Listing)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              When enabled, this property will NOT appear in public marketplace search results.
              Residents access exclusively via direct invite links.
            </p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={isInstitutionOnly}
              onChange={(e) => handleToggleVisibility(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary" />
          </label>
        </div>

        {/* Bulk CSV Importer */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div>
            <h2 className="text-base font-heading font-bold text-foreground">
              Bulk Resident Import (CSV)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Paste resident roster CSV data to auto-create accounts, assign beds, and issue welcome
              invite tokens.
            </p>
          </div>

          <textarea
            rows={5}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="w-full p-3 font-mono text-xs rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-primary"
          />

          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">
              Required headers: fullName, email, phone, roomNumber
            </span>
            <Button
              disabled={importing}
              onClick={handleBulkImport}
              className="bg-primary hover:opacity-90 text-white text-xs font-semibold py-2 px-6 rounded-xl shadow-sm"
            >
              {importing ? 'Importing Roster...' : 'Import Residents (CSV) →'}
            </Button>
          </div>

          {importResult && (
            <div className="p-4 rounded-xl bg-orange-50 border border-orange-200 text-xs text-orange-950">
              <p className="font-bold">Import Results:</p>
              <p>Successfully allocated: {importResult.imported} residents</p>
              {importResult.failed > 0 && (
                <p className="text-red-700">Failed rows: {importResult.failed}</p>
              )}
            </div>
          )}
        </div>

        {/* Current Allotment Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-base font-heading font-bold text-foreground">
              Active Resident Allotments
            </h2>
            <span className="text-xs font-semibold text-slate-500">
              {allotments.length} Allotted Beds
            </span>
          </div>

          {allotments.length === 0 ? (
            <div className="text-center py-12 text-xs text-slate-500">
              No residents allotted yet. Use the CSV importer above to upload your resident roster.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <tr>
                    <th className="py-3 px-4">Room</th>
                    <th className="py-3 px-4">Bed</th>
                    <th className="py-3 px-4">Resident Name</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Phone</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {allotments.map((a, i) => (
                    <tr key={i} className="hover:bg-slate-50/50">
                      <td className="py-3 px-4 font-semibold text-slate-800">{a.roomNumber}</td>
                      <td className="py-3 px-4 text-slate-600">{a.bedNumber}</td>
                      <td className="py-3 px-4 font-medium text-foreground">
                        {a.resident?.fullName || 'Unoccupied'}
                      </td>
                      <td className="py-3 px-4 text-slate-500">{a.resident?.email || '—'}</td>
                      <td className="py-3 px-4 text-slate-500">{a.resident?.phone || '—'}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                            a.status === 'OCCUPIED'
                              ? 'bg-slate-100 text-slate-700'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {a.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function InstitutionWorkspacePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
          <div className="text-sm text-slate-500">Loading institution workspace...</div>
        </div>
      }
    >
      <InstitutionWorkspaceContent />
    </Suspense>
  );
}
