# Optional AI / MCP roadmap

Phase 1: Local-first app (this release). No external model or MCP server. Existing on-device route suggestion is deterministic, not a generative AI model.

Phase 2: Development assistant. Connect a code agent with GitHub access scoped to this repository. Let Tyler request changes conversationally. Read AGENTS.md; propose changes on isolated branches, run tests, show screenshots and request review. Do not give the agent the production database or deployment credentials.

Phase 3: In-app trip assistant. Begin with local rule-based natural language drafts, then evaluate on-device models. A provider-neutral adapter could expose draft_trip, draft_edit, list_categories, list_entities and preview_deduction. Send only a draft proposal to the local validation service. User reviews/edits and confirms; use the same quota, validation and local persistence as the manual form.

External Grok or other hosted models / remote MCP servers: trip content cannot be sent under the present privacy promise. Ask Tyler for explicit approval, design a separate consent boundary, and disclose exactly which fields would leave the device. Do not expose raw trip logs, precise GPS, photos or auth secrets. Keep model keys server-side; never allow arbitrary model writes, archive deletion or paywall changes. Offer an opt-in model selector only after provider availability and terms are verified.
