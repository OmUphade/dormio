// ui-spec: design-system/dormio/pages/manage-mess-menu.md
'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ResidentTodayMenu from '@/components/ResidentTodayMenu';
import {
  ForkKnife,
  Plus,
  Trash,
  CheckCircle,
  FloppyDisk,
  Sparkle,
  Copy,
  ArrowLeft,
  Clock,
  WarningCircle,
} from '@phosphor-icons/react';

const DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];

const MEALS = [
  { id: 'BREAKFAST', label: 'Breakfast', defaultSlot: '07:30 - 09:30' },
  { id: 'LUNCH', label: 'Lunch', defaultSlot: '12:30 - 14:30' },
  { id: 'SNACKS', label: 'Snacks & High Tea', defaultSlot: '17:00 - 18:30' },
  { id: 'DINNER', label: 'Dinner', defaultSlot: '19:30 - 22:00' },
];

export default function ManageMessMenuPage() {
  const [selectedDay, setSelectedDay] = useState('MONDAY');
  const [weeklyMenu, setWeeklyMenu] = useState({});
  const [loading, setLoading] = useState(true);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [propertyId, setPropertyId] = useState('default-mess-01');

  // Input states for adding new dish
  const [newItemName, setNewItemName] = useState({
    BREAKFAST: '',
    LUNCH: '',
    SNACKS: '',
    DINNER: '',
  });
  const [newItemIsVeg, setNewItemIsVeg] = useState({
    BREAKFAST: true,
    LUNCH: true,
    SNACKS: true,
    DINNER: true,
  });
  const [newItemIsSpecial, setNewItemIsSpecial] = useState({
    BREAKFAST: false,
    LUNCH: false,
    SNACKS: false,
    DINNER: false,
  });

  useEffect(() => {
    async function loadMenu() {
      try {
        setLoading(true);
        const res = await fetch(`/api/v1/mess/${propertyId}/menu`);
        if (res.ok) {
          const data = await res.json();
          const menuByDayMeal = {};
          for (const d of DAYS) {
            menuByDayMeal[d] = {
              BREAKFAST: [],
              LUNCH: [],
              SNACKS: [],
              DINNER: [],
            };
          }
          for (const item of data.menus || []) {
            if (menuByDayMeal[item.dayOfWeek]) {
              menuByDayMeal[item.dayOfWeek][item.mealType] = item.items || [];
            }
          }
          setWeeklyMenu(menuByDayMeal);
        }
      } catch (err) {
        console.error('Failed to load menu schedule', err);
      } finally {
        setLoading(false);
      }
    }
    loadMenu();
  }, [propertyId]);

  const handleAddItem = (mealType) => {
    const name = (newItemName[mealType] || '').trim();
    if (!name) return;

    setWeeklyMenu((prev) => {
      const currentDayMenu = prev[selectedDay] || {};
      const currentList = currentDayMenu[mealType] || [];
      return {
        ...prev,
        [selectedDay]: {
          ...currentDayMenu,
          [mealType]: [
            ...currentList,
            {
              name,
              isVeg: newItemIsVeg[mealType],
              isSpecial: newItemIsSpecial[mealType],
            },
          ],
        },
      };
    });

    setNewItemName((prev) => ({ ...prev, [mealType]: '' }));
    setIsDirty(true);
  };

  const handleRemoveItem = (mealType, index) => {
    setWeeklyMenu((prev) => {
      const currentDayMenu = prev[selectedDay] || {};
      const currentList = [...(currentDayMenu[mealType] || [])];
      currentList.splice(index, 1);
      return {
        ...prev,
        [selectedDay]: {
          ...currentDayMenu,
          [mealType]: currentList,
        },
      };
    });
    setIsDirty(true);
  };

  const handleCopyFromDay = (fromDay) => {
    if (!weeklyMenu[fromDay]) return;
    setWeeklyMenu((prev) => ({
      ...prev,
      [selectedDay]: JSON.parse(JSON.stringify(prev[fromDay])),
    }));
    setIsDirty(true);
  };

  const handleSaveMenu = async () => {
    const formatted = [];
    for (const day of DAYS) {
      for (const meal of ['BREAKFAST', 'LUNCH', 'SNACKS', 'DINNER']) {
        const items = weeklyMenu[day]?.[meal] || [];
        formatted.push({
          dayOfWeek: day,
          mealType: meal,
          items,
        });
      }
    }

    try {
      const res = await fetch(`/api/v1/mess/${propertyId}/menu`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ menus: formatted }),
      });

      if (res.ok) {
        setSavedSuccess(true);
        setIsDirty(false);
        setTimeout(() => setSavedSuccess(false), 3000);
      }
    } catch (err) {
      console.error('Error saving weekly menu', err);
    }
  };

  // Build preview array for ResidentTodayMenu
  const previewMenus = (weeklyMenu[selectedDay] ? Object.entries(weeklyMenu[selectedDay]) : []).map(
    ([mealType, items]) => ({
      dayOfWeek: selectedDay,
      mealType,
      items,
    })
  );

  return (
    <div className="min-h-screen bg-canvas">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Breadcrumb & Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
              <Link href="/manage/inventory" className="hover:text-primary flex items-center gap-1">
                <ArrowLeft size={12} />
                <span>Operator Dashboard</span>
              </Link>
              <span>/</span>
              <span>Mess Console</span>
              <span>/</span>
              <span className="text-foreground font-semibold">Weekly Menu Planner</span>
            </div>
            <h1 className="font-heading font-bold text-2xl sm:text-3xl text-foreground flex items-center gap-2">
              <ForkKnife size={28} className="text-mess" weight="fill" />
              <span>Weekly Dining Schedule</span>
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Set planned dishes for each day of the week. Updates reflect instantly on resident
              apps.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {savedSuccess && (
              <span className="text-xs font-bold text-mess bg-muted px-3 py-1.5 rounded-pill border border-border flex items-center gap-1.5">
                <CheckCircle size={16} weight="fill" />
                Menu Published Successfully
              </span>
            )}
            <button
              type="button"
              onClick={handleSaveMenu}
              disabled={loading}
              className={`px-5 py-2.5 rounded-pill font-semibold text-xs sm:text-sm flex items-center gap-2 transition-colors shadow-sm ${
                isDirty
                  ? 'bg-primary text-primary-foreground hover:bg-secondary'
                  : 'bg-muted text-muted-foreground hover:bg-card border border-border'
              }`}
            >
              <FloppyDisk size={16} weight="fill" />
              <span>Publish Weekly Menu</span>
            </button>
          </div>
        </div>

        {/* Day of Week Navigation Rail */}
        <div className="bg-card p-2 sm:p-3 rounded-2xl border border-border flex items-center gap-2 overflow-x-auto scrollbar-none shadow-sm">
          {DAYS.map((day) => {
            const isSelected = selectedDay === day;
            const dayMenu = weeklyMenu[day] || {};
            const itemCount = Object.values(dayMenu).reduce(
              (acc, curr) => acc + (curr?.length || 0),
              0
            );

            return (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-2 ${
                  isSelected
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'bg-canvas text-foreground hover:bg-muted border border-border'
                }`}
              >
                <span>{day.slice(0, 3)}</span>
                <span
                  className={`w-4 h-4 rounded-full text-xs flex items-center justify-center font-normal ${
                    isSelected
                      ? 'bg-primary-foreground text-primary'
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {itemCount}
                </span>
              </button>
            );
          })}
        </div>

        {/* Workspace Grid: 8 Cols Editor / 4 Cols Live Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main 4-Quadrant Meal Planner */}
          <div className="lg:col-span-8 space-y-6">
            {/* Quick Actions Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-muted rounded-xl border border-border text-xs">
              <span className="font-semibold text-foreground">
                Editing <span className="text-primary font-bold">{selectedDay}</span> Schedule
              </span>

              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">Duplicate from:</span>
                <select
                  onChange={(e) => {
                    if (e.target.value) handleCopyFromDay(e.target.value);
                  }}
                  defaultValue=""
                  className="bg-card border border-border rounded-lg px-2.5 py-1 text-xs text-foreground cursor-pointer"
                >
                  <option value="" disabled>
                    Choose Day
                  </option>
                  {DAYS.filter((d) => d !== selectedDay).map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 4 Meal Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {MEALS.map((meal) => {
                const mealItems = weeklyMenu[selectedDay]?.[meal.id] || [];

                return (
                  <div
                    key={meal.id}
                    className="p-5 bg-card rounded-2xl border border-border shadow-sm space-y-4 flex flex-col justify-between"
                  >
                    <div>
                      {/* Card Header */}
                      <div className="flex items-center justify-between pb-3 border-b border-border">
                        <div>
                          <h3 className="font-heading font-bold text-base text-foreground">
                            {meal.label}
                          </h3>
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <Clock size={12} />
                            {meal.defaultSlot}
                          </span>
                        </div>
                        <span className="px-2 py-0.5 rounded-pill bg-muted border border-border text-xs font-semibold text-foreground">
                          {mealItems.length} dishes
                        </span>
                      </div>

                      {/* Item Pills List */}
                      <div className="mt-4 space-y-2 min-h-24">
                        {mealItems.length > 0 ? (
                          mealItems.map((item, idx) => (
                            <div
                              key={idx}
                              className="flex items-center justify-between p-2 rounded-lg bg-canvas border border-border text-xs gap-2 group"
                            >
                              <div className="flex items-center gap-2 overflow-hidden">
                                <span
                                  className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                                    item.isVeg ? 'bg-mess' : 'bg-destructive'
                                  }`}
                                  title={item.isVeg ? 'Veg' : 'Non-Veg'}
                                />
                                <span className="font-medium text-foreground truncate">
                                  {item.name}
                                </span>
                                {item.isSpecial && (
                                  <span className="px-1.5 py-0.2 rounded-pill bg-secondary text-primary-foreground text-xs font-bold shrink-0 flex items-center gap-0.5">
                                    <Sparkle size={10} weight="fill" />
                                    Special
                                  </span>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRemoveItem(meal.id, idx)}
                                className="text-muted-foreground hover:text-destructive p-1 rounded transition-colors opacity-70 group-hover:opacity-100"
                                title="Remove dish"
                              >
                                <Trash size={14} />
                              </button>
                            </div>
                          ))
                        ) : (
                          <div className="text-center py-6 text-xs text-muted-foreground italic">
                            No dishes added yet for {meal.label.toLowerCase()}.
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Quick Add Dish Bar */}
                    <div className="pt-3 border-t border-border space-y-2">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          placeholder={`Add ${meal.label} item...`}
                          value={newItemName[meal.id] || ''}
                          onChange={(e) =>
                            setNewItemName((prev) => ({ ...prev, [meal.id]: e.target.value }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddItem(meal.id);
                            }
                          }}
                          className="flex-1 bg-canvas border border-border rounded-lg px-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddItem(meal.id)}
                          className="px-3 py-1.5 bg-primary text-primary-foreground rounded-lg text-xs font-bold hover:bg-secondary transition-colors shrink-0 flex items-center gap-1"
                        >
                          <Plus size={14} weight="bold" />
                          <span>Add</span>
                        </button>
                      </div>

                      {/* Veg/Non-Veg & Special Toggles */}
                      <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={newItemIsVeg[meal.id]}
                            onChange={(e) =>
                              setNewItemIsVeg((prev) => ({
                                ...prev,
                                [meal.id]: e.target.checked,
                              }))
                            }
                            className="rounded border-border text-mess focus:ring-mess"
                          />
                          <span>Pure Veg</span>
                        </label>

                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={newItemIsSpecial[meal.id]}
                            onChange={(e) =>
                              setNewItemIsSpecial((prev) => ({
                                ...prev,
                                [meal.id]: e.target.checked,
                              }))
                            }
                            className="rounded border-border text-secondary focus:ring-secondary"
                          />
                          <span>Special Dish</span>
                        </label>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right 4-Cols: Live Resident View Preview */}
          <div className="lg:col-span-4 space-y-4 sticky top-20">
            <div className="p-4 bg-muted rounded-2xl border border-border space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-primary">
                Live Resident Preview
              </span>
              <p className="text-xs text-muted-foreground">
                This is how residents in your hostel / subscribers see {selectedDay}'s menu on their
                mobile screen.
              </p>
            </div>

            <ResidentTodayMenu
              menus={previewMenus}
              timings={{
                breakfast: { start: '07:30', end: '09:30' },
                lunch: { start: '12:30', end: '14:30' },
                snacks: { start: '17:00', end: '18:30' },
                dinner: { start: '19:30', end: '22:00' },
              }}
              skipCutoffHours={4}
            />
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
