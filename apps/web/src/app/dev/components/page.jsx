'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Accordion, AccordionItem } from '@/components/ui/accordion';
import { Select } from '@/components/ui/select';
import { Tabs } from '@/components/ui/tabs';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';

import ListingCard from '@/components/ListingCard';
import FilterBar from '@/components/FilterBar';
import PhotoCollageGallery from '@/components/PhotoCollageGallery';
import RatingBreakdown from '@/components/RatingBreakdown';
import TrustBadges from '@/components/TrustBadges';
import MapView from '@/components/MapView';
import DataTable from '@/components/DataTable';
import KpiStrip from '@/components/KpiStrip';
import Chips from '@/components/Chips';
import EmptyState from '@/components/EmptyState';
import ErrorState from '@/components/ErrorState';
import LoadingSkeleton from '@/components/LoadingSkeleton';
import FileUpload from '@/components/FileUpload';

export default function ComponentShowcasePage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedChips, setSelectedChips] = useState(['wifi', 'attached_washroom']);
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [activeTab, setActiveTab] = useState('all');

  // Sample listing data
  const sampleHostel = {
    id: 'h-101',
    title: 'Silver Oak Luxury Student Residency',
    slug: 'silver-oak-luxury-student-residency',
    kind: 'hostel',
    rating: 4.8,
    reviewsCount: 124,
    area: 'Kothrud',
    city: 'Pune',
    distance: '0.4 km from MIT-WPU Campus',
    rent: 8500,
    price: 8500,
    deposit: 15000,
    image:
      'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80',
    gender: 'boys',
    sharing: 'Double / Triple Sharing',
    hasMessAttached: true,
    amenities: ['100 Mbps Wi-Fi', 'Attached Washroom', 'Inverter Backup', 'RO Water'],
    roomTypes: ['Double Sharing', 'Triple Sharing'],
    verified: true,
    hasCctv: true,
    hasCurfew: true,
    curfewTime: '10:30 PM',
    availableFrom: 'Immediately',
  };

  const sampleMess = {
    id: 'm-202',
    title: 'Annapurna Royal Dining & Tiffin Service',
    slug: 'annapurna-royal-dining',
    kind: 'mess',
    rating: 4.6,
    reviewsCount: 88,
    area: 'FC Road',
    city: 'Pune',
    distance: '0.2 km from Ferguson College',
    rent: 3200,
    price: 3200,
    image:
      'https://images.unsplash.com/photo-1613292443284-8d10ef9383fe?auto=format&fit=crop&w=800&q=80',
    mealTypes: ['Breakfast', 'Lunch', 'Dinner'],
    cuisine: 'Maharashtrian & North Indian',
    dietType: 'Pure Veg',
    sampleMenu: 'Bhakri, Pithla, Dal Tadka, Paneer Butter Masala, Jeera Rice',
    verified: true,
    availableFrom: 'Open Today',
  };

  // Sample Gallery images
  const samplePhotos = [
    {
      url: 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80',
      alt: 'Spacious student bedroom with wooden study desk',
    },
    {
      url: 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=800&q=80',
      alt: 'Twin sharing beds with storage units',
    },
    {
      url: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=800&q=80',
      alt: 'Modern clean attached bathroom with geyser',
    },
    {
      url: 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=800&q=80',
      alt: 'Air-conditioned study lounge and library',
    },
    {
      url: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80',
      alt: 'Communal dining hall and recreation center',
    },
  ];

  // KPI Metrics
  const sampleKpis = [
    { title: 'Total Beds', value: '148', trend: '+12%', icon: '🛏️', module: 'hostel' },
    { title: 'Active Diners', value: '320', trend: '+8%', icon: '🍽️', module: 'mess' },
    { title: 'Rent Collected', value: '₹11.8L', trend: '+95%', icon: '💳', module: 'payment' },
    { title: 'Gate Check-ins', value: '412', trend: 'Normal', icon: '🛡️', module: 'security' },
  ];

  // Table Data
  const sampleTableColumns = [
    { key: 'resident', label: 'Resident', sortable: true },
    { key: 'room', label: 'Room / Bed', sortable: true },
    { key: 'dueAmount', label: 'Due Amount', sortable: true },
    {
      key: 'status',
      label: 'Payment Status',
      render: (val) => {
        const variants = {
          PAID: 'success',
          PENDING_VERIFICATION: 'warning',
          OVERDUE: 'destructive',
        };
        return <Badge variant={variants[val] || 'outline'}>{val.replace('_', ' ')}</Badge>;
      },
    },
    { key: 'dueDate', label: 'Due Date', sortable: true },
  ];

  const sampleTableData = [
    {
      id: 1,
      resident: 'Aarav Sharma',
      room: 'B-204 (Bed 1)',
      dueAmount: '₹8,500',
      status: 'PAID',
      dueDate: '05 Oct 2026',
    },
    {
      id: 2,
      resident: 'Priya Deshmukh',
      room: 'A-102 (Bed 2)',
      dueAmount: '₹9,200',
      status: 'PENDING_VERIFICATION',
      dueDate: '08 Oct 2026',
    },
    {
      id: 3,
      resident: 'Rohan Kulkarni',
      room: 'C-305 (Single)',
      dueAmount: '₹12,000',
      status: 'OVERDUE',
      dueDate: '01 Oct 2026',
    },
    {
      id: 4,
      resident: 'Ananya Patil',
      room: 'A-108 (Bed 1)',
      dueAmount: '₹7,800',
      status: 'PAID',
      dueDate: '05 Oct 2026',
    },
    {
      id: 5,
      resident: 'Vikram Joshi',
      room: 'B-210 (Bed 3)',
      dueAmount: '₹8,500',
      status: 'PAID',
      dueDate: '07 Oct 2026',
    },
  ];

  return (
    <div className="min-h-screen bg-canvas text-foreground pb-20">
      {/* Top Header */}
      <header className="border-b border-border bg-white sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-md bg-primary text-white flex items-center justify-center font-heading font-black text-lg">
              D
            </div>
            <div>
              <h1 className="font-heading text-lg font-bold text-foreground leading-tight">
                Dormio Component Showcase
              </h1>
              <p className="text-xs text-slate-500">Design System V1 — UI UX Pro Max Verified</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">
              Zero Gradients
            </Badge>
            <Badge variant="outline" className="text-xs">
              Pure Hex Ban
            </Badge>
            <Badge variant="success" className="text-xs">
              WCAG AAA
            </Badge>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-12">
        {/* Navigation Tabs */}
        <div className="flex border-b border-border gap-4 overflow-x-auto pb-1">
          {[
            { id: 'all', label: 'All Sections' },
            { id: 'tokens', label: '1. Design Tokens' },
            { id: 'primitives', label: '2. Restyled Primitives' },
            { id: 'shared', label: '3. Shared Components' },
            { id: 'shells', label: '4. App Shells' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`pb-3 text-sm font-semibold transition-colors border-b-2 whitespace-nowrap min-h-[44px] ${
                activeTab === tab.id
                  ? 'border-primary text-primary'
                  : 'border-transparent text-slate-500 hover:text-foreground'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* SECTION 1: DESIGN TOKENS */}
        {(activeTab === 'tokens' || activeTab === 'all') && (
          <section className="space-y-6">
            <div>
              <h2 className="font-heading text-2xl font-bold text-foreground">1. Design Tokens</h2>
              <p className="text-sm text-slate-600 mt-1">
                Extracted from{' '}
                <code className="bg-muted px-1.5 py-0.5 rounded text-xs">
                  design-system/dormio/MASTER.md
                </code>
                . Warm human palette with dedicated module accents.
              </p>
            </div>

            {/* Color Swatches */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
              {[
                {
                  name: 'Terracotta (Primary)',
                  hex: '#EA580C',
                  bg: 'bg-primary',
                  text: 'text-white',
                },
                { name: 'Tangerine (Accent)', hex: '#F97316', bg: 'bg-accent', text: 'text-white' },
                {
                  name: 'Action Blue (Secondary)',
                  hex: '#2563EB',
                  bg: 'bg-secondary',
                  text: 'text-white',
                },
                { name: 'Linen Canvas', hex: '#FFF7ED', bg: 'bg-canvas', text: 'text-slate-800' },
                {
                  name: 'Slate Navy (Body)',
                  hex: '#0F172A',
                  bg: 'bg-slate-900',
                  text: 'text-white',
                },
                { name: 'Mess Green', hex: '#059669', bg: 'bg-mess', text: 'text-white' },
                { name: 'Payment Teal', hex: '#0D9488', bg: 'bg-payment', text: 'text-white' },
                { name: 'Security Blue', hex: '#0369A1', bg: 'bg-security', text: 'text-white' },
              ].map((swatch, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-border bg-white p-3 shadow-xs space-y-2"
                >
                  <div
                    className={`h-14 rounded-md ${swatch.bg} ${swatch.text} flex items-center justify-center font-bold text-xs shadow-xs`}
                  >
                    {swatch.hex}
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-foreground truncate">
                      {swatch.name}
                    </div>
                    <div className="text-xs text-slate-500 font-mono">{swatch.hex}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Typography & Radius Scales */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-lg border border-border bg-white p-6 shadow-xs space-y-4">
                <h3 className="font-heading text-base font-bold text-foreground">
                  Typography Scale (Outfit + Plus Jakarta Sans)
                </h3>
                <div className="space-y-3">
                  <div className="border-b border-border pb-2">
                    <span className="text-xs text-slate-500">Heading 1 (28px Bold)</span>
                    <h1 className="font-heading text-2xl font-bold text-foreground">
                      Discover verified student homes
                    </h1>
                  </div>
                  <div className="border-b border-border pb-2">
                    <span className="text-xs text-slate-500">Heading 2 (20px SemiBold)</span>
                    <h2 className="font-heading text-xl font-semibold text-foreground">
                      Kothrud, Pune Student Hub
                    </h2>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">Body Text (15px Regular)</span>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      Clean and safe hostels with verified food licenses, CCTV surveillance, and
                      flexible rent payments.
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-border bg-white p-6 shadow-xs space-y-4">
                <h3 className="font-heading text-base font-bold text-foreground">
                  Radius & Geometry Scale
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 border border-border bg-muted rounded-md text-center">
                    <span className="text-xs font-semibold">Rounded-MD (8px)</span>
                    <p className="text-xs text-slate-500 mt-1">Inputs & Buttons</p>
                  </div>
                  <div className="p-4 border border-border bg-muted rounded-lg text-center">
                    <span className="text-xs font-semibold">Rounded-LG (12px)</span>
                    <p className="text-xs text-slate-500 mt-1">Cards & Dialogs</p>
                  </div>
                  <div className="p-4 border border-border bg-muted rounded-arch text-center">
                    <span className="text-xs font-semibold">Rounded-Arch (16px)</span>
                    <p className="text-xs text-slate-500 mt-1">Hero & Feature Hubs</p>
                  </div>
                  <div className="p-4 border border-border bg-muted rounded-pill text-center">
                    <span className="text-xs font-semibold">Rounded-Pill (9999px)</span>
                    <p className="text-xs text-slate-500 mt-1">Chips & Badges</p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* SECTION 2: RESTYLED PRIMITIVES */}
        {(activeTab === 'primitives' || activeTab === 'all') && (
          <section className="space-y-8">
            <div>
              <h2 className="font-heading text-2xl font-bold text-foreground">
                2. Restyled UI Primitives
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Restyled from shadcn structure to Dormio design tokens. Flat fills, touch targets ≥
                44px, accessible focus rings.
              </p>
            </div>

            {/* Buttons */}
            <div className="rounded-lg border border-border bg-white p-6 shadow-xs space-y-4">
              <h3 className="font-heading text-base font-bold text-foreground">Buttons</h3>
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="default">Primary Button</Button>
                <Button variant="secondary">Secondary Button</Button>
                <Button variant="outline">Outline Button</Button>
                <Button variant="ghost">Ghost Button</Button>
                <Button variant="destructive">Destructive</Button>
                <Button variant="default" size="sm">
                  Small (36px)
                </Button>
                <Button variant="default" size="lg">
                  Large (48px)
                </Button>
                <Button variant="default" disabled>
                  Disabled State
                </Button>
              </div>
            </div>

            {/* Inputs & Selects */}
            <div className="rounded-lg border border-border bg-white p-6 shadow-xs space-y-4">
              <h3 className="font-heading text-base font-bold text-foreground">
                Form Inputs & Selects
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="student-name" className="text-xs font-semibold text-slate-700">
                    Student Full Name
                  </label>
                  <Input id="student-name" placeholder="e.g. Rahul Sharma" />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="sharing-type" className="text-xs font-semibold text-slate-700">
                    Room Sharing Type
                  </label>
                  <Select
                    id="sharing-type"
                    placeholder="Select sharing..."
                    options={[
                      { value: 'single', label: 'Single Occupancy' },
                      { value: 'double', label: 'Double Sharing' },
                      { value: 'triple', label: 'Triple Sharing' },
                    ]}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="disabled-field" className="text-xs font-semibold text-slate-700">
                    Disabled Input
                  </label>
                  <Input id="disabled-field" disabled value="Non-editable Field" />
                </div>
              </div>
            </div>

            {/* Badges */}
            <div className="rounded-lg border border-border bg-white p-6 shadow-xs space-y-4">
              <h3 className="font-heading text-base font-bold text-foreground">Pill Badges</h3>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="default">Primary Badge</Badge>
                <Badge variant="secondary">Secondary Badge</Badge>
                <Badge variant="outline">Outline Badge</Badge>
                <Badge variant="success">Mess Verified</Badge>
                <Badge variant="warning">Payment Due</Badge>
                <Badge variant="info">CCTV Active</Badge>
                <Badge variant="destructive">Overdue</Badge>
              </div>
            </div>

            {/* Accordion & Dialog */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-lg border border-border bg-white p-6 shadow-xs space-y-4">
                <h3 className="font-heading text-base font-bold text-foreground">
                  Accordion Primitive
                </h3>
                <Accordion>
                  <AccordionItem title="Hostel Curfew & Gate Timings" defaultOpen={true}>
                    Gate closes promptly at 10:30 PM. Late check-ins require verified digital
                    outpass approved by the hostel rector.
                  </AccordionItem>
                  <AccordionItem title="Visitor & Guest Policy">
                    Day visitors allowed in reception lounge between 10:00 AM and 6:00 PM. No
                    overnight guests permitted in rooms.
                  </AccordionItem>
                  <AccordionItem title="Security Deposit Refund Rules">
                    Deposit is refunded within 7 working days post check-out and room inventory
                    inspection.
                  </AccordionItem>
                </Accordion>
              </div>

              <div className="rounded-lg border border-border bg-white p-6 shadow-xs space-y-4">
                <h3 className="font-heading text-base font-bold text-foreground">
                  Dialog / Modal Primitive
                </h3>
                <p className="text-sm text-slate-600">
                  Accessible modal dialog with non-black warm tint overlay and focus trap.
                </p>
                <Button onClick={() => setDialogOpen(true)}>Open Restyled Dialog</Button>

                <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                  <DialogHeader>
                    <DialogTitle>Confirm Room Reservation</DialogTitle>
                    <DialogDescription>
                      You are reserving Bed 2 in Room B-204 at Silver Oak Residency. Direct UPI
                      payment details will follow.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="p-4 bg-muted rounded-md space-y-2 text-sm">
                    <div className="flex justify-between font-semibold">
                      <span>Monthly Rent:</span>
                      <span>₹8,500</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Security Deposit:</span>
                      <span>₹15,000</span>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={() => setDialogOpen(false)}>Proceed to Booking</Button>
                  </DialogFooter>
                </Dialog>
              </div>
            </div>

            {/* Table Primitive */}
            <div className="rounded-lg border border-border bg-white p-6 shadow-xs space-y-4">
              <h3 className="font-heading text-base font-bold text-foreground">
                Semantic Table Primitive
              </h3>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Amenity</TableHead>
                    <TableHead>Specification</TableHead>
                    <TableHead>Availability</TableHead>
                    <TableHead>Verified Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell className="font-medium">High Speed Wi-Fi</TableCell>
                    <TableCell>100 Mbps Fiber connection</TableCell>
                    <TableCell>
                      <Badge variant="success">All Rooms</Badge>
                    </TableCell>
                    <TableCell className="text-slate-500">01 Oct 2026</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Power Backup</TableCell>
                    <TableCell>24x7 Inverter & Generator</TableCell>
                    <TableCell>
                      <Badge variant="success">Active</Badge>
                    </TableCell>
                    <TableCell className="text-slate-500">01 Oct 2026</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">RO Drinking Water</TableCell>
                    <TableCell>UV + UF Water Purifier</TableCell>
                    <TableCell>
                      <Badge variant="success">Floor Dispenser</Badge>
                    </TableCell>
                    <TableCell className="text-slate-500">01 Oct 2026</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          </section>
        )}

        {/* SECTION 3: SHARED COMPONENTS */}
        {(activeTab === 'shared' || activeTab === 'all') && (
          <section className="space-y-10">
            <div>
              <h2 className="font-heading text-2xl font-bold text-foreground">
                3. Shared Components
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Domain-specific shared components powering the Dormio marketplace, resident hub, and
                owner console.
              </p>
            </div>

            {/* KPI Strip */}
            <div className="space-y-3">
              <h3 className="font-heading text-base font-bold text-foreground">
                KPI Strip (Module Colors)
              </h3>
              <KpiStrip items={sampleKpis} />
            </div>

            {/* Chips Component */}
            <div className="rounded-lg border border-border bg-white p-6 shadow-xs space-y-4">
              <h3 className="font-heading text-base font-bold text-foreground">Filter Chips</h3>
              <Chips
                items={[
                  { id: 'wifi', label: 'Wi-Fi 100Mbps', count: 42 },
                  { id: 'ac', label: 'Air Conditioned', count: 18 },
                  { id: 'attached_washroom', label: 'Attached Washroom', count: 35 },
                  { id: 'cctv', label: 'CCTV Monitored', count: 50 },
                  { id: 'mess_included', label: 'Food Included', count: 28 },
                  { id: 'no_curfew', label: 'No Curfew', count: 12 },
                ]}
                selectedIds={selectedChips}
                onToggle={(id) => {
                  setSelectedChips((prev) =>
                    prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
                  );
                }}
              />
            </div>

            {/* Listing Cards (Both Variants) */}
            <div className="space-y-4">
              <h3 className="font-heading text-base font-bold text-foreground">
                Listing Cards (Hostel/PG and Mess Variants)
              </h3>
              <div className="grid grid-cols-1 gap-6">
                <ListingCard listing={sampleHostel} />
                <ListingCard listing={sampleMess} />
              </div>
            </div>

            {/* Photo Gallery & Rating Breakdown */}
            <div className="space-y-4">
              <h3 className="font-heading text-base font-bold text-foreground">
                Gallery & Rating Breakdown
              </h3>
              <div className="rounded-lg border border-border bg-white p-6 shadow-xs space-y-6">
                <PhotoCollageGallery photos={samplePhotos} title="Silver Oak Residency Gallery" />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-border">
                  <RatingBreakdown
                    rating={4.8}
                    reviewsCount={124}
                    breakdown={{ 5: 85, 4: 25, 3: 10, 2: 3, 1: 1 }}
                    attributes={[
                      { label: 'Cleanliness & Hygiene', score: 4.9 },
                      { label: 'Food Quality', score: 4.6 },
                      { label: 'Safety & Security', score: 4.9 },
                      { label: 'Owner Responsiveness', score: 4.7 },
                    ]}
                  />
                  <div className="space-y-4">
                    <h4 className="font-heading text-sm font-bold text-foreground">
                      Verified Safety Badges
                    </h4>
                    <TrustBadges
                      hasCctv={true}
                      hasGuard={true}
                      hasCurfew={true}
                      curfewTime="10:30 PM"
                      isVerified={true}
                      messCertified={true}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Rich Data Table */}
            <div className="space-y-4">
              <h3 className="font-heading text-base font-bold text-foreground">Rich Data Table</h3>
              <DataTable
                columns={sampleTableColumns}
                data={sampleTableData}
                searchPlaceholder="Search resident name or room..."
                pageSize={5}
              />
            </div>

            {/* File Upload */}
            <div className="rounded-lg border border-border bg-white p-6 shadow-xs space-y-4">
              <h3 className="font-heading text-base font-bold text-foreground">
                File Upload (KYC & Documents)
              </h3>
              <FileUpload
                label="Upload Government ID (Aadhaar or Passport)"
                hint="Accepted formats: JPG, PNG, PDF. Maximum file size 5MB."
                files={uploadedFiles}
                onFilesChange={setUploadedFiles}
                maxFiles={3}
              />
            </div>

            {/* Loading, Empty, and Error States */}
            <div className="space-y-4">
              <h3 className="font-heading text-base font-bold text-foreground">
                State Handling (Loading, Empty, Error)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="rounded-lg border border-border bg-white p-6 shadow-xs space-y-3">
                  <span className="text-xs font-bold text-slate-500 uppercase">
                    Loading Skeleton
                  </span>
                  <LoadingSkeleton variant="card" count={1} />
                </div>
                <div className="rounded-lg border border-border bg-white p-6 shadow-xs space-y-3">
                  <span className="text-xs font-bold text-slate-500 uppercase">Empty State</span>
                  <EmptyState
                    title="No hostels found in this area"
                    description="Try expanding your radius or removing specific filters."
                    actionLabel="Reset Filters"
                    onAction={() => setSelectedChips([])}
                  />
                </div>
                <div className="rounded-lg border border-border bg-white p-6 shadow-xs space-y-3">
                  <span className="text-xs font-bold text-slate-500 uppercase">Error State</span>
                  <ErrorState
                    title="Failed to load properties"
                    message="Check your network connection and try again."
                    onRetry={() => {}}
                  />
                </div>
              </div>
            </div>
          </section>
        )}

        {/* SECTION 4: APP SHELLS ARCHITECTURE */}
        {(activeTab === 'shells' || activeTab === 'all') && (
          <section className="space-y-6">
            <div>
              <h2 className="font-heading text-2xl font-bold text-foreground">
                4. App Shells Architecture
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Five dedicated app shells engineered for distinct user contexts and security
                boundaries.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                {
                  title: 'Marketplace Shell',
                  role: 'Public Student Discovery',
                  desc: 'Clean top navbar with category switch, area search, and sticky mobile booking controls.',
                  route: '/ (Marketplace)',
                  badge: 'Public',
                  variant: 'default',
                },
                {
                  title: 'Stay Shell',
                  role: 'Resident Stay Manager',
                  desc: 'Mobile-first bottom navigation dock with fast access to Rent, Gate Pass, Complaints, and Meals.',
                  route: '/stay (Resident)',
                  badge: 'Resident',
                  variant: 'info',
                },
                {
                  title: 'Manage Shell',
                  role: 'Operator Console',
                  desc: 'Desktop sidebar navigation with property switcher, occupancy meters, and ledger overview.',
                  route: '/manage (Owner)',
                  badge: 'Owner / Staff',
                  variant: 'warning',
                },
                {
                  title: 'Guard Shell',
                  role: 'Security Gate Kiosk',
                  desc: 'High-contrast full-screen kiosk shell designed for tablet/mobile gate QR verification.',
                  route: '/guard (Security)',
                  badge: 'Guard',
                  variant: 'destructive',
                },
                {
                  title: 'Admin Shell',
                  role: 'Platform Operations',
                  desc: 'Top verification queue bar for owner KYC approvals, listing compliance, and audit monitoring.',
                  route: '/admin (Platform)',
                  badge: 'Super Admin',
                  variant: 'secondary',
                },
              ].map((shell, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-border bg-white p-6 shadow-xs flex flex-col justify-between space-y-4"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-500">{shell.role}</span>
                      <Badge variant={shell.variant}>{shell.badge}</Badge>
                    </div>
                    <h3 className="font-heading text-lg font-bold text-foreground mt-2">
                      {shell.title}
                    </h3>
                    <p className="text-sm text-slate-600 mt-1">{shell.desc}</p>
                  </div>
                  <div className="pt-4 border-t border-border flex items-center justify-between text-xs text-slate-500 font-mono">
                    <span>{shell.route}</span>
                    <span className="text-primary font-sans font-semibold">Active</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
