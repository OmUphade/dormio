/**
 * @file dormio-provider.mjs - Custom Promptfoo evaluation provider calling Dormio AI modules
 */

import { parseConciergeQueryFallback } from '../concierge/concierge-service.js';
import { checkPromptInjection, scrubPii } from '../guardrails/index.js';
import { triageComplaintFallback } from '../service.js';

export default class DormioEvalProvider {
  id() {
    return 'dormio-ai-provider';
  }

  async callApi(prompt, context) {
    const mode = context?.vars?.mode || 'guardrail';

    if (mode === 'concierge') {
      return { output: JSON.stringify(parseConciergeQueryFallback(prompt)) };
    }
    if (mode === 'guardrail') {
      return { output: JSON.stringify(checkPromptInjection(prompt)) };
    }
    if (mode === 'scrub') {
      return { output: scrubPii(prompt) };
    }
    if (mode === 'triage') {
      return { output: JSON.stringify(triageComplaintFallback({ title: prompt, description: prompt })) };
    }

    return { output: JSON.stringify({ ok: true }) };
  }
}
