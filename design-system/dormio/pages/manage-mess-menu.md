# Manage Mess Menu Page — route `/manage/mess/menu`

Purpose / primary action: Operator weekly menu management tool allowing mess owners and kitchen managers to view, update, and publish 7-day dining menus (Breakfast, Lunch, Snacks, Dinner) with dietary tags, special items, and live sync to resident dashboards.
Audience: Mess owners, kitchen managers, and dining hall administrators.

## UI UX Pro Max evidence

Commands run (exact) and the result chosen from each:

- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "forms" --domain ux` → Result: Inline Validation & Form Guidance; validate on blur for text fields; keep day-by-day meal tabs structured; prevent accidental loss of unsaved dish edits.
- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "flat" --domain style` → Result: flat-design (2D layout, high contrast, clean solid borders, no gradients, no black borders, fast responsive interactions, clear active state pills).
- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "Rendering" --stack nextjs` → Result: Mark interactive form managers explicitly as Client Components with `use client`; colocate day/meal tab selectors and dish pill editors.

Selection rationale:
Kitchen staff need an ultra-intuitive, zero-friction interface to quickly adjust daily dishes (e.g. swapping Paneer for Chole on Tuesday or marking Friday Dinner as Non-Veg feast). The interface uses 7 day-of-week pill tabs across the top, followed by 4 distinct meal cards (Breakfast, Lunch, Snacks, Dinner) with quick item entry pills, veg/non-veg toggle dots, and a one-tap "Save & Publish Menu" action.

## Composition

Pattern: Tabbed Day Schedule with 4-Quadrant Meal Card Grid.
How it differs from neighbouring pages (`/messes/[id]` and `/owner/properties/new`): This is an operations management workspace with edit-in-place dish tags, batch publish capabilities, and live preview of how residents will see today's meal.
Signature element: Day-of-week navigation rail with completion indicators (green dot if all 4 meals planned), itemized meal cards with dietary badges, and a "Copy Menu to Next Week" shortcut.

### Layout sketch 360px:

```
[Sticky Header: Menu Manager · Monday | Save Button]
[Horizontal Scrollable Day Pills: Mon (Active) | Tue | Wed | Thu | Fri | Sat | Sun]
[Meal Card: Breakfast (07:30 - 09:30)]
  - Dish List: [Poha & Sev (Veg)] [Chai (Veg)]
  - Quick Add Dish Input + Add Button
[Meal Card: Lunch (12:30 - 14:30)]
  - Dish List: [Paneer Masala (Veg)] [Dal Tadka] [Rice] [3 Phulkas]
  - Quick Add Dish Input
[Meal Card: Snacks (17:00 - 18:30)]
[Meal Card: Dinner (19:30 - 22:00)]
[Sticky Bottom Bar: "Save Changes" (Active when dirty)]
```

### Layout sketch 768px:

```
[Top Navigation: Mess Console · Weekly Menu Planner]
[Sub-header: Select Property Dropdown | Day-of-Week Tab Bar]
[2x2 Grid of Meal Cards]:
  [Breakfast Card]    [Lunch Card]
  [Snacks Card]       [Dinner Card]
[Floating Action Pill: "Save Weekly Schedule"]
```

### Layout sketch 1280px:

```
[Header: Dormio Operator · Weekly Menu Master Planner]
[Left Sidebar: Day Navigator (Mon - Sun) with meal count badges]
[Main Workspace (Center 8 cols)]:
  [Day Title Banner: "Monday's Dining Schedule" · Quick Copy from Sunday button]
  [4 Expanded Meal Sections with drag/reorder dish pills, Veg/Non-Veg toggles, and Special tag]
[Right Panel (4 cols)]:
  [Live Resident Preview Widget: Exact replica of resident's "Today's Menu" mobile card]
```

## Screenshot review log

- 360px: Clean mobile day tab scrolling, full-width meal cards with tap-to-remove dish pills and easy keyboard input.
- 768px: Balanced 2-column grid showing all meal slots simultaneously without horizontal crowding.
- 1280px: 3-column operator layout with instant live resident preview on the right side.
