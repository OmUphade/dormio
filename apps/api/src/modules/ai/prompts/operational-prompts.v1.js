/**
 * @file operational-prompts.v1.js - Versioned prompts for complaint triage, owner listing assistant, and review summaries
 */

export const TRIAGE_PROMPT_VERSION = 'complaint-triage/v1.0.0';
export const LISTING_ASSIST_PROMPT_VERSION = 'listing-assistant/v1.0.0';
export const REVIEW_SUMMARY_PROMPT_VERSION = 'review-summary/v1.0.0';

export function buildComplaintTriagePrompt({ title, description, existingTickets = [] }) {
  const recentSummary = existingTickets
    .slice(0, 5)
    .map((t) => `- [${t.id}] ${t.title} (${t.category}, ${t.status})`)
    .join('\n');

  return {
    version: TRIAGE_PROMPT_VERSION,
    system: `Triage a hostel maintenance/resident complaint into strict JSON:
{
  "category": "PLUMBING" | "ELECTRICAL" | "CARPENTRY" | "CLEANLINESS" | "INTERNET_WIFI" | "NOISE_SECURITY" | "MESS_FOOD" | "OTHER",
  "priority": "LOW" | "MEDIUM" | "HIGH" | "URGENT",
  "suggestedAssigneeRole": "MAINTENANCE" | "WARDEN" | "MESS_MANAGER",
  "isPossibleDuplicate": boolean,
  "duplicateOfId": string | null,
  "rationale": string
}
Urgent examples: power outage, water burst, lock broken, medical/safety hazard, severe leak.
Never copy personal details into rationale. Output ONLY valid JSON.`,
    user: `Title: ${title}\nDescription: ${description}\nRecent open tickets:\n${recentSummary || 'None'}`,
  };
}

export function buildListingAssistantPrompt(input, nearbyBenchmark) {
  return {
    version: LISTING_ASSIST_PROMPT_VERSION,
    system: `You are Dormio Owner Listing Assistant. Help an owner improve a hostel/PG/mess listing as strict JSON:
{
  "suggestedDescription": string (70-120 words, welcoming, factual, India student context, no emojis),
  "missingInfoFlags": string[],
  "suggestedMinRentPaise": integer,
  "rentRationale": string
}
Output ONLY valid JSON.`,
    user: JSON.stringify({ listing: input, nearbyBenchmark }),
  };
}

export function buildReviewSummaryPrompt({ title, reviews }) {
  const sanitized = reviews.slice(0, 15).map((r) => ({
    overallRating: r.overallRating,
    title: r.title,
    comment: r.comment,
  }));

  return {
    version: REVIEW_SUMMARY_PROMPT_VERSION,
    system: `Summarize verified reviews for "${title}" into strict JSON:
{
  "pros": string[] (max 4 concise points),
  "cons": string[] (max 3 concise points),
  "summaryText": string (2-3 neutral sentences grounded only in provided reviews)
}
Never invent claims not present in the reviews. Strip any names or phone numbers. Output ONLY valid JSON.`,
    user: JSON.stringify(sanitized),
  };
}
