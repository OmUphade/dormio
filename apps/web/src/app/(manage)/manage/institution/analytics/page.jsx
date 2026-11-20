// ui-spec: design-system/dormio/pages/institution-dashboard.md
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Building2,
  GraduationCap,
  Users,
  UtensilsCrossed,
  Download,
  CheckCircle,
  FileSpreadsheet,
  FileText,
  TrendingUp,
  ShieldAlert,
  ArrowRight,
} from 'lucide-react';

export default function InstitutionAnalyticsPage() {
  const [academicTerm, setAcademicTerm] = useState('Fall 2026');
  const [downloadNotice, setDownloadNotice] = useState(null);

  const campusRollup = {
    totalWings: 4,
    totalCapacity: 650,
    totalHoused: 620,
    overallOccupancy: 95.4,
    messDiningAttendance: 88.2,
    disciplinaryIncidentsCount: 3,
  };

  const wings = [
    {
      id: 'wing-a',
      name: 'Vivekananda Boys Wing A',
      genderPolicy: 'MALE',
      capacity: 200,
      occupied: 198,
      occupancyRate: 99,
      pendingFeesPaise: 12000000,
      complianceStatus: 'VERIFIED',
    },
    {
      id: 'wing-b',
      name: 'Sarojini Girls Wing B',
      genderPolicy: 'FEMALE',
      capacity: 220,
      occupied: 215,
      occupancyRate: 97,
      pendingFeesPaise: 8500000,
      complianceStatus: 'VERIFIED',
    },
    {
      id: 'wing-c',
      name: 'Postgraduate Scholars Wing C',
      genderPolicy: 'COED',
      capacity: 120,
      occupied: 110,
      occupancyRate: 91,
      pendingFeesPaise: 4000000,
      complianceStatus: 'VERIFIED',
    },
    {
      id: 'wing-d',
      name: 'International Scholars Wing D',
      genderPolicy: 'COED',
      capacity: 110,
      occupied: 97,
      occupancyRate: 88,
      pendingFeesPaise: 9500000,
      complianceStatus: 'VERIFIED',
    },
  ];

  const departmentDistribution = [
    { department: 'Engineering & Technology', studentCount: 279, percentage: 45 },
    { department: 'Computer Applications', studentCount: 155, percentage: 25 },
    { department: 'Management Studies', studentCount: 112, percentage: 18 },
    { department: 'Applied Sciences & Research', studentCount: 74, percentage: 12 },
  ];

  const handleExport = (reportName, format) => {
    setDownloadNotice(`Generating ${reportName} (${format})... Download complete.`);
    setTimeout(() => setDownloadNotice(null), 3000);
  };

  return (
    <div className="min-h-screen bg-sand-canvas text-slate-navy pb-16">
      {/* Header Bar */}
      <div className="bg-surface border-b border-warm-border sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-action-blue/10 text-action-blue border border-action-blue/20">
                Institutional Campus Oversight
              </span>
              <span className="text-xs text-slate-muted">MIT World Peace University</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-heading font-bold text-slate-navy mt-1">
              Campus Housing & Residency Analytics
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <select
              value={academicTerm}
              onChange={(e) => setAcademicTerm(e.target.value)}
              className="bg-sand-canvas border border-warm-border rounded-lg px-3 py-2 text-sm text-slate-navy focus:outline-none focus:ring-2 focus:ring-action-blue"
            >
              <option value="Fall 2026">Semester: Fall 2026 (Active)</option>
              <option value="Spring 2026">Semester: Spring 2026</option>
            </select>
            <Link
              href="/manage/institution"
              className="px-3.5 py-2 bg-action-blue hover:bg-action-blue/90 text-white font-medium text-xs rounded-lg flex items-center gap-1.5 transition-colors shadow-sm"
            >
              <Users className="w-4 h-4" />
              <span>Bulk Roster Import</span>
            </Link>
          </div>
        </div>
      </div>

      {downloadNotice && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4">
          <div className="p-3 bg-mint-leaf/10 border border-mint-leaf/20 rounded-lg text-sm text-mint-leaf font-medium flex items-center justify-between">
            <span>{downloadNotice}</span>
            <CheckCircle className="w-4 h-4" />
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        {/* Compliance Ribbon */}
        <div className="p-4 bg-surface rounded-xl border border-warm-border shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-slate-navy font-medium">
            <CheckCircle className="w-4 h-4 text-mint-leaf" />
            <span>
              Campus Housing Compliance:{' '}
              <strong>UGC / AICTE Student Safety Guidelines 2026 Verified</strong>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => handleExport('Campus Residency Roster', 'CSV')}
              className="px-3 py-1.5 bg-sand-canvas hover:bg-warm-border rounded text-xs font-semibold text-slate-navy flex items-center gap-1 border border-warm-border transition-colors"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-action-blue" />
              <span>Export Roster (CSV)</span>
            </button>
            <button
              onClick={() => handleExport('Compliance Audit Log', 'PDF')}
              className="px-3 py-1.5 bg-sand-canvas hover:bg-warm-border rounded text-xs font-semibold text-slate-navy flex items-center gap-1 border border-warm-border transition-colors"
            >
              <FileText className="w-3.5 h-3.5 text-terracotta" />
              <span>Audit Log (PDF)</span>
            </button>
          </div>
        </div>

        {/* Top 4-Card KPI Banner */}
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 bg-surface rounded-xl border border-warm-border shadow-sm">
            <div className="text-xs font-semibold text-slate-muted uppercase tracking-wider">
              Campus Capacity
            </div>
            <div className="mt-2 text-2xl sm:text-3xl font-heading font-bold text-slate-navy">
              {campusRollup.totalHoused}{' '}
              <span className="text-sm font-normal text-slate-muted">
                / {campusRollup.totalCapacity}
              </span>
            </div>
            <div className="mt-2 text-xs text-mint-leaf font-semibold flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>
                {campusRollup.overallOccupancy}% Housed across {campusRollup.totalWings} wings
              </span>
            </div>
          </div>

          <div className="p-5 bg-surface rounded-xl border border-warm-border shadow-sm">
            <div className="text-xs font-semibold text-slate-muted uppercase tracking-wider">
              Mess Dining Usage
            </div>
            <div className="mt-2 text-2xl sm:text-3xl font-heading font-bold text-slate-navy">
              {campusRollup.messDiningAttendance}%
            </div>
            <div className="mt-2 text-xs text-slate-muted">
              Average daily meal attendance (Breakfast/Lunch/Dinner)
            </div>
          </div>

          <div className="p-5 bg-surface rounded-xl border border-warm-border shadow-sm">
            <div className="text-xs font-semibold text-slate-muted uppercase tracking-wider">
              Fee Collection
            </div>
            <div className="mt-2 text-2xl sm:text-3xl font-heading font-bold text-slate-navy">
              96.8%
            </div>
            <div className="mt-2 text-xs text-mint-leaf font-medium">
              Zero cash policy enforced via UPI-direct
            </div>
          </div>

          <div className="p-5 bg-surface rounded-xl border border-warm-border shadow-sm">
            <div className="text-xs font-semibold text-slate-muted uppercase tracking-wider">
              Disciplinary Incidents
            </div>
            <div className="mt-2 text-2xl sm:text-3xl font-heading font-bold text-destructive">
              {campusRollup.disciplinaryIncidentsCount}
            </div>
            <div className="mt-2 text-xs text-slate-muted">
              Resolved in accordance with warden disciplinary protocol
            </div>
          </div>
        </div>

        {/* Main 2-Column Analytical Grid (60% / 40%) */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left: Multi-Wing Comparative Capacity Bars (60% / 7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-surface rounded-xl border border-warm-border shadow-sm p-6">
              <div className="flex items-center justify-between pb-4 border-b border-warm-border">
                <h2 className="text-lg font-heading font-bold text-slate-navy flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-action-blue" />
                  <span>Hostel Wings Occupancy Benchmark</span>
                </h2>
                <span className="text-xs font-semibold text-slate-muted bg-sand-canvas px-2.5 py-1 rounded-lg border border-warm-border">
                  4 Active Wings
                </span>
              </div>

              <div className="mt-6 space-y-5">
                {wings.map((wing) => (
                  <div
                    key={wing.id}
                    className="p-4 bg-sand-canvas rounded-lg border border-warm-border space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-bold text-slate-navy text-sm">{wing.name}</span>
                        <span className="ml-2 text-xs px-2 py-0.5 rounded bg-surface border border-warm-border text-slate-muted">
                          {wing.genderPolicy}
                        </span>
                      </div>
                      <span className="text-sm font-heading font-bold text-slate-navy">
                        {wing.occupancyRate}%
                      </span>
                    </div>

                    <div className="w-full bg-surface rounded-full h-2.5 overflow-hidden border border-warm-border">
                      <div
                        className="bg-action-blue h-2.5 rounded-full"
                        style={{ width: `${wing.occupancyRate}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-muted pt-1">
                      <span>
                        {wing.occupied} of {wing.capacity} Beds Allotted
                      </span>
                      <span>Dues: ₹{(wing.pendingFeesPaise / 100).toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Accessible comparison table */}
              <div className="mt-6 pt-4 border-t border-warm-border">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-muted">
                  Tabular Capacity Breakdown
                </span>
                <table className="w-full mt-2 text-xs text-left">
                  <thead>
                    <tr className="border-b border-warm-border text-slate-muted">
                      <th className="py-1">Wing Name</th>
                      <th className="py-1">Type</th>
                      <th className="py-1">Occupied / Cap</th>
                      <th className="py-1">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-warm-border text-slate-navy">
                    {wings.map((w) => (
                      <tr key={w.id}>
                        <td className="py-1 font-medium">{w.name}</td>
                        <td className="py-1">{w.genderPolicy}</td>
                        <td className="py-1">
                          {w.occupied}/{w.capacity}
                        </td>
                        <td className="py-1 font-semibold text-mint-leaf">{w.complianceStatus}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right: Departmental Quota Bars & Compliance (40% / 5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-surface rounded-xl border border-warm-border shadow-sm p-6">
              <h2 className="text-lg font-heading font-bold text-slate-navy flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-terracotta" />
                <span>Department Student Distribution</span>
              </h2>
              <p className="text-xs text-slate-muted mt-1">
                Hostel bed quota allocation across university faculties
              </p>

              <div className="mt-6 space-y-4">
                {departmentDistribution.map((dept) => (
                  <div key={dept.department} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-slate-navy">{dept.department}</span>
                      <span className="text-slate-muted font-medium">
                        {dept.studentCount} Students ({dept.percentage}%)
                      </span>
                    </div>
                    <div className="w-full bg-sand-canvas rounded-full h-2.5 overflow-hidden border border-warm-border">
                      <div
                        className="bg-terracotta h-2.5 rounded-full"
                        style={{ width: `${dept.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 pt-4 border-t border-warm-border">
                <Link
                  href="/manage/institution"
                  className="text-xs text-action-blue hover:underline font-semibold flex items-center justify-between"
                >
                  <span>Open Institution Resident Roster</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Mess Utilization Card */}
            <div className="bg-surface rounded-xl border border-warm-border shadow-sm p-6">
              <h2 className="text-base font-heading font-bold text-slate-navy flex items-center gap-2">
                <UtensilsCrossed className="w-4 h-4 text-mint-leaf" />
                <span>Mess Dining Telemetry</span>
              </h2>
              <div className="mt-3 space-y-2 text-xs text-slate-muted">
                <div className="flex justify-between py-1 border-b border-warm-border">
                  <span>Central Dining Hall 1</span>
                  <strong className="text-slate-navy">310 Diners / Day</strong>
                </div>
                <div className="flex justify-between py-1 border-b border-warm-border">
                  <span>Girls Hostel Dining Mess</span>
                  <strong className="text-slate-navy">215 Diners / Day</strong>
                </div>
                <div className="flex justify-between py-1">
                  <span>Average Daily Food Wastage</span>
                  <strong className="text-mint-leaf">3.2% (Below 5% Benchmark)</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
