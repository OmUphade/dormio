// ui-spec: design-system/dormio/MASTER.md
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function ContextSwitcher({
  memberships = [
    {
      id: 'mem-1',
      type: 'PROPERTY',
      role: 'RESIDENT',
      name: 'Greenfields PG — Room 204',
      kind: 'PG',
      propertyId: 'prop-1',
    },
    {
      id: 'mem-2',
      type: 'PROPERTY',
      role: 'SUBSCRIBER',
      name: 'Annapurna Mess — Dinner Plan',
      kind: 'MESS',
      propertyId: 'prop-2',
    },
    {
      id: 'mem-3',
      type: 'ORGANIZATION',
      role: 'OWNER',
      name: 'Shivaji Stays Pvt Ltd',
      kind: 'ORG',
      orgId: 'org-1',
    },
  ],
  activeMembershipId = 'mem-1',
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [selectedId, setSelectedId] = useState(activeMembershipId);

  const active = memberships.find((m) => m.id === selectedId) || memberships[0];

  const handleSelect = (mem) => {
    setSelectedId(mem.id);
    setOpen(false);

    if (mem.role === 'OWNER' || mem.role === 'PROPERTY_MANAGER') {
      router.push(`/manage/${mem.propertyId || mem.orgId}/overview`);
    } else if (mem.role === 'RESIDENT' || mem.role === 'SUBSCRIBER') {
      router.push(`/stay/${mem.propertyId}`);
    } else if (mem.role === 'GUARD') {
      router.push('/guard');
    }
  };

  const getBadgeColor = (kind) => {
    if (kind === 'MESS') return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    if (kind === 'PG' || kind === 'HOSTEL') return 'bg-orange-100 text-primary border-orange-200';
    return 'bg-slate-100 text-slate-800 border-slate-200';
  };

  return (
    <div className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-medium text-slate-800 hover:bg-slate-50 transition-colors shadow-xs"
        aria-expanded={open}
        aria-haspopup="true"
      >
        <span
          className={`px-1.5 py-0.5 rounded-full text-xs font-semibold border ${getBadgeColor(
            active.kind
          )}`}
        >
          {active.role}
        </span>
        <span className="max-w-[160px] truncate">{active.name}</span>
        <svg
          className={`w-3.5 h-3.5 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="origin-top-left absolute left-0 mt-2 w-72 rounded-2xl shadow-lg bg-white border border-slate-200 ring-1 ring-black ring-opacity-5 divide-y divide-slate-100 z-50 focus:outline-none">
            <div className="p-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Switch Workspace / Stay
              </p>
            </div>
            <div className="p-1.5 space-y-1">
              {memberships.map((mem) => {
                const isCurrent = mem.id === selectedId;
                return (
                  <button
                    key={mem.id}
                    type="button"
                    onClick={() => handleSelect(mem)}
                    className={`w-full text-left p-2.5 rounded-xl text-xs flex items-center justify-between transition-colors ${
                      isCurrent
                        ? 'bg-orange-50 font-semibold text-primary'
                        : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="truncate pr-2">
                      <div className="truncate">{mem.name}</div>
                      <div className="text-xs text-slate-500 font-normal mt-0.5">{mem.role}</div>
                    </div>
                    <span
                      className={`px-1.5 py-0.5 rounded text-xs font-medium border shrink-0 ${getBadgeColor(
                        mem.kind
                      )}`}
                    >
                      {mem.kind}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
