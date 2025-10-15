# Unreleased Changes

## Added

### Travel & Hospitality Extension

- **Travel namespace (`travel.*`)** - Portable, industry-standard namespace for time-bound, rules-heavy inventory including:
  - Temporal types: dates, stay rules, availability calendars
  - Location & routing: depot networks, one-way matrices
  - Eligibility & risk: age/license requirements, insurance tiers, security deposits
  - Pricing & fees: itemized fee lines, tax lines, mileage policies
  - Quote lifecycle: hold states, TTL, repricing triggers
  - Fulfillment & compliance: merchant types, VAT handling, invoice issuers
  - Add-ons & policies: optional extras with per-date availability
  - Rich metadata: photos, reviews, capabilities, terms URLs

- **JSON Schemas** (Draft 2020-12):
  - `spec/json-schema/schema.travel.common.json` - Common travel types
  - `spec/json-schema/schema.travel.feed.json` - Product feed namespace
  - `spec/json-schema/schema.travel.checkout.json` - Checkout attachment

- **OpenAPI Components** (v3.1):
  - `spec/openapi/openapi.travel_extensions.yaml` - Travel schema components and lifecycle callbacks
  - Composes with existing ACP checkout via `allOf` (non-breaking)

- **Examples**:
  - `examples/examples.travel.feed.json` - Campervan rental example
  - `examples/examples.travel.checkout.json` - Checkout session with travel context
  - `examples/vendor/ic.travel.overlay.json` - Vendor-specific overlay example

- **RFC Documentation**:
  - `rfcs/rfc.travel-hospitality-extension.md` - Complete design rationale, integration patterns, and rollout plan

- **Testing & CI**:
  - `tests/validate_travel_examples.mjs` - Ajv-based schema validation
  - `.github/workflows/ci.travel.yml` - CI workflow for travel extension
  - `package.json` - Added `test:travel` script

## Notes

- **Backward Compatibility**: Purely additive extension; no breaking changes to existing ACP specs
- **Namespace Isolation**: `travel.*` namespace allows agents to ignore if not applicable
- **Vendor Neutrality**: Vendor-specific fields remain in `examples/vendor/` only, not in core spec
- **Webhook Support**: Recommended lifecycle events: `QUOTE_HELD`, `QUOTE_EXPIRED`, `BOOKING_CONFIRMED`, `BOOKING_CANCELLED`
