# AI Search Concierge & Resident Assistant Page — route `/assistant` (P-04l)

Purpose / primary action: Two-mode trustworthy AI assistant — (1) **Public Search Concierge** for seekers to translate plain-language preferences into verified public listings and side-by-side comparisons; (2) **Resident Stay Assistant** for authenticated residents to query property rules/FAQs/menus/dues via RAG and safely confirm or cancel proposed write actions (raise complaint, outpass, skip meal).
Audience: Seekers browsing hostels/PGs/messes and verified residents managing daily stays.

## UI UX Pro Max evidence

Commands run (exact) and the result chosen from each:

- `python .agents/skills/ui-ux-pro-max/scripts/search.py "chat assistant confirmation card ai disclosure concierge" --design-system -p "Dormio"` → Returned `Minimalism & Swiss Style` with `Outfit` headings + clean light surfaces; rejected the skill's default AI-purple `#7C3AED` note per `docs/Design.md` §3 Ban 6 ("No AI purple/pink aesthetics") and substituted `Knowledge Base/Documentation` Accent Blue `#2563EB` (`bg-ai`) paired with `MASTER.md` Warm Linen `#FFF7ED` (`bg-canvas`) and Deep Slate Navy `#0F172A` (`text-foreground`).
- `python .agents/skills/ui-ux-pro-max/scripts/search.py "saas productivity support documentation" --domain color` → `Knowledge Base/Documentation` palette: Slate `#475569` + Action Blue `#2563EB` + White cards `#FFFFFF` + Destructive `#DC2626` for clear visual distinction between verified factual citations and action warnings.
- `python .agents/skills/ui-ux-pro-max/scripts/search.py "flat clean editorial card" --domain style` → `flat-design` (Flat 2D, no gradients, no glassmorphism blur, clean 1-2px borders, high contrast, fast transitions 150-200ms).
- `python .agents/skills/ui-ux-pro-max/scripts/search.py "chat conversational interface empty state feedback" --domain ux` → Guide users with helpful starter prompt chips in empty state; highlight active mode tab with clear underline/fill; accessible confirmation buttons.
- `python .agents/skills/ui-ux-pro-max/scripts/search.py "chat robot sparkles send check warning" --domain icons` → Phosphor Icons: `ChatCircle`, `Warning`, `Share` (plus `@phosphor-icons/react` `PaperPlaneRight`, `CheckCircle`, `ThumbsUp`, `ThumbsDown`, `BookOpen`, `MagnifyingGlass`, `ShieldCheck`).
- `python .agents/skills/ui-ux-pro-max/scripts/search.py "card dialog badge button" --stack shadcn` → Compound card components, accessible button focus rings, named imports.
- `python .agents/skills/ui-ux-pro-max/scripts/search.py "streaming form" --stack nextjs` → Progressive streamed text display without blocking layout.

Selection rationale:
AI features fail user trust when answers look like unverified black-box guesses or execute side effects silently. Using Concierge Blue (`--color-ai`: `#2563EB`) with explicit AI disclosure pills, ground-truth source chips (`[House Rule]`, `[Mess Menu]`), public listing comparison strips, and high-contrast Warning/Confirm action proposal cards fulfills P-04l while maintaining a clear visual distinction from the search results grid (`/search`) and dashboard layouts (`/owner/dashboard`).

## Composition

Pattern: Focused Editorial Conversation Column + Context Mode Rail (2-pane on desktop, single-stack on mobile with quick mode switch).
How it differs from neighbouring pages (`/search` and `/stay`): Unlike `/search`'s split map feed and `/stay`'s widget deck, `/assistant` centers on a chronological dialogue canvas paired with an interactive Context & Capabilities Rail containing prompt starters, extracted filter pills, and pending confirmation status.
Signature element: "Human-in-the-Loop Confirmation Card" with explicit Confirm / Cancel controls (`border-warning bg-card`) and inline RAG Source Citation Chips (`[House Rule]`).

### Layout sketch 360px:

```
[Navbar: Dormio · AI Assistant]
[AI Disclosure Ribbon: "AI-assisted responses · Writes require confirmation"]
[Mode Switcher Tabs: (Search Concierge) (Resident Assistant)]
[Conversation Feed:
  - Assistant Welcome Card + Starter Chips ("Girls PG Hinjawadi <10k", "What is curfew time?")
  - User Bubble (right, Concierge Blue fill)
  - Assistant Response Card (left, flat White card):
    - Streamed answer text
    - Source Chips ([House Rule: Curfew Policy])
    - Embedded Public Listing Cards OR Proposal Confirmation Card ([Confirm] [Cancel])
    - Feedback Row ([Helpful] [Report Incorrect])]
[Sticky Bottom Composer: Input + Send Button (44px touch target)]
```

### Layout sketch 768px:

```
[Navbar]
[Top Mode Switch + AI Transparency Banner]
[Single Centered Workspace (max-w-3xl mx-auto) with Quick Prompt Bar + Streamed Conversation Feed + Sticky Composer]
```

### Layout sketch 1280px:

```
[Navbar]
[Main 12-Column Grid (max-w-7xl mx-auto)]:
  - Left Context Rail (4 cols):
    - Mode Toggle (Search Concierge vs Resident Assistant)
    - Active Scope Card (Public Marketplace vs Scoped Property)
    - Quick Prompt Starters (1-click fill)
    - Safety Guarantee Panel ("Private data stays local · Zero silent actions")
  - Right Conversation Stage (8 cols):
    - AI Disclosure Header + Clear Session action
    - Scrollable Message Thread (User messages, Streamed Assistant replies, Listing Result Cards, Explicit Confirmation Cards, Source Chips, Thumbs Up/Down + Report Wrong Answer)
    - Composer Bar with 44px+ accessible Send button
```

## Components used and new components needed

- Used: `Navbar`, `Footer`, `Badge`, `Button`, `ListingCard` (public fields layout)
- New components: `AiAssistantWorkspace` (`apps/web/src/components/AiAssistantWorkspace.jsx`)

## States

- **Loading:** Streamed typing indicator dots inside an Assistant card with "Checking property rules / public listings...".
- **Empty:** Welcome card explaining capabilities + 4 clickable starter prompts.
- **Error:** Non-blocking inline alert banner offering a retry or direct link to `/search` or `/stay/complaints`.
- **Offline:** Explicit status notice explaining live AI requests require network connectivity, with quick navigation to cached `/search` or `/stay`.

## Copy deck

- Title: "Dormio AI Concierge & Resident Assistant"
- Disclosure badge: "AI Disclosure: Answers are AI-generated. Verify critical lease/payment details."
- Mode 1: "Public Search Concierge" — "Ask in plain English for hostels, PGs, or messes."
- Mode 2: "Resident Assistant" — "Ask property rules, check dues, or propose complaints & outpasses."
- Confirmation CTA: "Confirm & Submit" / "Cancel Proposal"
- Feedback CTA: "Report inaccurate answer"

## Imagery needs

- Flat vector Phosphor icons only (`ChatCircle`, `ShieldCheck`, `CheckCircle`, `Warning`, `MagnifyingGlass`, `PaperPlaneRight`, `BookOpen`); zero emojis, zero raster AI avatars.

## Screenshot review log

- **Round 1 (2026-12-04):** Captured 360px, 768px, 1280px (`design-system/dormio/screenshots/ai-assistant/`). All 3 viewports passed `horizontalOverflow=false`. Review identified two improvements: (1) on mobile (360px/768px), the left Context Rail appeared above the main chat stage; (2) disabled Send button used `opacity-50` over blue fill instead of high-contrast muted surface tokens.
- **Round 2 (2026-12-04):** Reordered mobile grid (`order-1 lg:order-2` for conversation stage) and updated disabled Send button to `disabled:bg-muted disabled:text-muted-foreground`. Axe-core reports 0 violations inside `AiAssistantWorkspace` (the single contrast alert on `/assistant` belongs to shared `Navbar`/`Footer` Terracotta `#EA580C`, logged in `memory.md` for global polish).
