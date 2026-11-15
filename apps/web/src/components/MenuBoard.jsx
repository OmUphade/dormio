'use client';

import React, { useState } from 'react';
import { ForkKnife, Clock, Sparkle, CheckCircle } from '@phosphor-icons/react';

export default function MenuBoard({ weeklyMenu, todayDay = 'MONDAY', timings }) {
  const [activeDay, setActiveDay] = useState(todayDay);
  const [activeMeal, setActiveMeal] = useState('LUNCH');

  const days = [
    { key: 'MONDAY', label: 'Mon' },
    { key: 'TUESDAY', label: 'Tue' },
    { key: 'WEDNESDAY', label: 'Wed' },
    { key: 'THURSDAY', label: 'Thu' },
    { key: 'FRIDAY', label: 'Fri' },
    { key: 'SATURDAY', label: 'Sat' },
    { key: 'SUNDAY', label: 'Sun' },
  ];

  const mealSlots = [
    {
      key: 'BREAKFAST',
      label: 'Breakfast',
      time: timings?.breakfast
        ? `${timings.breakfast.start} - ${timings.breakfast.end}`
        : '07:30 - 09:30',
    },
    {
      key: 'LUNCH',
      label: 'Lunch',
      time: timings?.lunch ? `${timings.lunch.start} - ${timings.lunch.end}` : '12:30 - 14:30',
    },
    {
      key: 'SNACKS',
      label: 'Snacks',
      time: timings?.snacks ? `${timings.snacks.start} - ${timings.snacks.end}` : '17:00 - 18:30',
    },
    {
      key: 'DINNER',
      label: 'Dinner',
      time: timings?.dinner ? `${timings.dinner.start} - ${timings.dinner.end}` : '19:30 - 22:00',
    },
  ];

  // Find menu items for active day & meal
  const currentSlotMenu = (weeklyMenu || []).find(
    (m) => m.dayOfWeek === activeDay && m.mealType === activeMeal
  );

  const items = currentSlotMenu?.items || [
    { name: 'Fresh Seasonal Curry', isVeg: true },
    { name: 'Dal Fry & Steamed Basmati Rice', isVeg: true },
    { name: 'Hot Tawa Phulkas / Rotis', isVeg: true },
    { name: 'Fresh Green Salad & Curd', isVeg: true },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header with live serving tag */}
      <div className="p-4 sm:p-6 bg-emerald-50/60 border-b border-emerald-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center">
            <ForkKnife size={16} weight="fill" />
          </div>
          <div>
            <h3 className="font-heading font-bold text-slate-800 text-base sm:text-lg">
              Live Dining Menu Schedule
            </h3>
            <p className="text-xs text-slate-500">Cooked fresh daily with 100% RO filtered water</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-600 text-white text-xs font-semibold shadow-sm">
          <Clock size={14} weight="fill" />
          <span>Now Serving: Lunch until 2:30 PM</span>
        </div>
      </div>

      {/* 7-Day Day Switcher Pills */}
      <div className="p-4 sm:px-6 bg-slate-50/70 border-b border-slate-200">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {days.map((day) => {
            const isSelected = activeDay === day.key;
            const isToday = todayDay === day.key;
            return (
              <button
                key={day.key}
                type="button"
                onClick={() => setActiveDay(day.key)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                  isSelected
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-white text-slate-700 border border-slate-200 hover:border-emerald-300'
                }`}
              >
                <span>{day.label}</span>
                {isToday && (
                  <span
                    className={`ml-1.5 text-xs px-1.5 py-0.2 rounded-full ${isSelected ? 'bg-emerald-800 text-emerald-100' : 'bg-emerald-100 text-emerald-700'}`}
                  >
                    Today
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Meal Category Tabs (Breakfast, Lunch, Snacks, Dinner) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 border-b border-slate-200">
        {mealSlots.map((slot) => {
          const isSelected = activeMeal === slot.key;
          return (
            <button
              key={slot.key}
              type="button"
              onClick={() => setActiveMeal(slot.key)}
              className={`py-3 px-3 text-center border-r last:border-r-0 border-slate-200 transition-colors ${
                isSelected
                  ? 'bg-white border-b-2 border-b-emerald-600 text-emerald-800 font-bold'
                  : 'bg-slate-50/50 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <span className="block text-xs font-bold">{slot.label}</span>
              <span className="block text-xs text-slate-400 font-normal">{slot.time}</span>
            </button>
          );
        })}
      </div>

      {/* Menu Dishes List */}
      <div className="p-5 sm:p-6 space-y-3">
        <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
          <span className="font-semibold text-slate-700">
            {activeDay} • {activeMeal} SPREAD
          </span>
          <span className="flex items-center gap-2">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-600" /> Veg
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-600" /> Non-Veg / Special
            </span>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {items.map((item, idx) => (
            <div
              key={idx}
              className={`p-3.5 rounded-xl border flex items-center justify-between transition-all ${
                item.isSpecial
                  ? 'bg-amber-50/60 border-amber-200 shadow-sm'
                  : 'bg-slate-50/50 border-slate-200'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                    item.isVeg
                      ? 'bg-emerald-600 ring-2 ring-emerald-100'
                      : 'bg-amber-600 ring-2 ring-amber-100'
                  }`}
                />
                <div>
                  <span className="text-xs sm:text-sm font-semibold text-slate-800 block">
                    {item.name}
                  </span>
                  {item.description && (
                    <span className="text-xs text-slate-500 font-normal">{item.description}</span>
                  )}
                </div>
              </div>
              {item.isSpecial && (
                <span className="flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                  <Sparkle size={12} weight="fill" /> Special
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
