'use client';

import React, { useState, useMemo } from 'react';
import {
  ForkKnife,
  Clock,
  Sparkle,
  CheckCircle,
  ThumbsUp,
  WarningCircle,
  CaretRight,
  Sun,
  Moon,
  Coffee,
} from '@phosphor-icons/react';

const MEAL_META = {
  BREAKFAST: { label: 'Breakfast', icon: Coffee, defaultTime: '07:30 - 09:30' },
  LUNCH: { label: 'Lunch', icon: Sun, defaultTime: '12:30 - 14:30' },
  SNACKS: { label: 'Snacks & Tea', icon: Coffee, defaultTime: '17:00 - 18:30' },
  DINNER: { label: 'Dinner', icon: Moon, defaultTime: '19:30 - 22:00' },
};

export default function ResidentTodayMenu({
  menus = [],
  timings = {},
  skipCutoffHours = 4,
  onSkipClick,
  onRateClick,
}) {
  const [selectedMeal, setSelectedMeal] = useState(null);

  // Determine current day of week and active meal
  const todayDay = useMemo(() => {
    const days = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
    return days[new Date().getDay()];
  }, []);

  const todayMeals = useMemo(() => {
    const dayFiltered = menus.filter((m) => m.dayOfWeek === todayDay);
    if (dayFiltered.length > 0) return dayFiltered;

    // Fallback standard meals for today
    return [
      {
        mealType: 'BREAKFAST',
        items: [
          { name: 'Poha with Roasted Peanuts & Sev', isVeg: true },
          { name: 'Adrak Chai / Fresh Milk', isVeg: true },
        ],
      },
      {
        mealType: 'LUNCH',
        items: [
          { name: 'Paneer Butter Masala', isVeg: true },
          { name: 'Panchmel Dal Tadka & Jeera Rice', isVeg: true },
          { name: '3 Whole Wheat Phulkas & Salad', isVeg: true },
        ],
      },
      {
        mealType: 'SNACKS',
        items: [
          { name: 'Crispy Veg Samosa & Imli Chutney', isVeg: true },
          { name: 'Special Cardamom Tea', isVeg: true },
        ],
      },
      {
        mealType: 'DINNER',
        items: [
          { name: 'Chole Masala / Egg Curry (Optional)', isVeg: true, isSpecial: true },
          { name: 'Steamed Basmati Rice & Dal Fry', isVeg: true },
          { name: 'Gulab Jamun (2 pcs)', isVeg: true, isSpecial: true },
        ],
      },
    ];
  }, [menus, todayDay]);

  // Find currently active meal based on time of day
  const activeMealType = useMemo(() => {
    const now = new Date();
    const currentMins = now.getHours() * 60 + now.getMinutes();

    for (const [mealType, slot] of Object.entries(timings || {})) {
      if (slot?.start && slot?.end) {
        const [sH, sM] = slot.start.split(':').map(Number);
        const [eH, eM] = slot.end.split(':').map(Number);
        const startTotal = sH * 60 + sM;
        const endTotal = eH * 60 + eM;
        if (currentMins >= startTotal && currentMins <= endTotal) {
          return mealType.toUpperCase();
        }
      }
    }

    // Default approximation
    const hour = now.getHours();
    if (hour < 10) return 'BREAKFAST';
    if (hour < 15) return 'LUNCH';
    if (hour < 19) return 'SNACKS';
    return 'DINNER';
  }, [timings]);

  return (
    <div className="bg-card rounded-2xl border border-border overflow-hidden shadow-sm">
      {/* Top Banner */}
      <div className="p-4 sm:p-5 bg-muted border-b border-border flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <ForkKnife size={18} className="text-mess" weight="fill" />
            <h3 className="font-heading font-bold text-base sm:text-lg text-foreground">
              Today's Dining Menu
            </h3>
            <span className="px-2.5 py-0.5 rounded-pill bg-mess text-card text-xs font-semibold">
              {todayDay}
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Prepared fresh daily in separate kitchens • Pure RO filtered water
          </p>
        </div>

        <div className="flex items-center gap-2">
          {onSkipClick && (
            <button
              type="button"
              onClick={onSkipClick}
              className="px-3 py-1.5 rounded-pill border border-border bg-card text-foreground hover:bg-muted text-xs font-semibold transition-colors flex items-center gap-1 shadow-sm"
            >
              <Clock size={14} className="text-secondary" />
              <span>Skip Meal ({skipCutoffHours}h Cutoff)</span>
            </button>
          )}
        </div>
      </div>

      {/* Meal Slots Accordion / Grid */}
      <div className="p-4 sm:p-5 divide-y divide-border">
        {todayMeals.map((meal) => {
          const type = meal.mealType;
          const meta = MEAL_META[type] || {
            label: type,
            icon: ForkKnife,
            defaultTime: 'Scheduled',
          };
          const Icon = meta.icon;
          const isActive = activeMealType === type;
          const timeSlot = timings[type.toLowerCase()]
            ? `${timings[type.toLowerCase()].start} - ${timings[type.toLowerCase()].end}`
            : meta.defaultTime;

          return (
            <div
              key={type}
              className={`py-3.5 first:pt-0 last:pb-0 transition-colors ${
                isActive
                  ? 'bg-canvas -mx-4 sm:-mx-5 px-4 sm:px-5 rounded-xl border border-mess/20'
                  : ''
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                      isActive ? 'bg-mess text-card' : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    <Icon size={16} weight={isActive ? 'fill' : 'regular'} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-heading font-bold text-sm text-foreground">
                        {meta.label}
                      </span>
                      {isActive && (
                        <span className="px-2 py-0.5 rounded-pill bg-mess text-card text-xs font-bold flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-card animate-pulse" />
                          Serving Now
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <Clock size={12} />
                      {timeSlot}
                    </span>
                  </div>
                </div>

                {onRateClick && (
                  <button
                    type="button"
                    onClick={() => onRateClick(type)}
                    className="text-xs font-medium text-primary hover:underline shrink-0"
                  >
                    Rate Meal
                  </button>
                )}
              </div>

              {/* Items List */}
              <div className="mt-2.5 pl-10 flex flex-wrap gap-2">
                {(meal.items || []).map((item, idx) => (
                  <div
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-card border border-border text-xs text-foreground shadow-sm"
                  >
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        item.isVeg ? 'bg-mess' : 'bg-destructive'
                      }`}
                      title={item.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
                    />
                    <span className="font-medium">{item.name}</span>
                    {item.isSpecial && (
                      <span className="px-1.5 py-0.2 rounded-pill bg-secondary text-primary-foreground text-xs font-bold flex items-center gap-0.5">
                        <Sparkle size={10} weight="fill" />
                        Special
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
