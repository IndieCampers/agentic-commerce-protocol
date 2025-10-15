# RFC: Travel & Hospitality Extension for ACP

**Status:** Draft
**Authors:** Indie Campers + community
**Target Version:** 1.0.0 (non-breaking additive)
**API Version:** 2025-09-29

---

## Problem

The current Agentic Commerce Protocol (ACP) is optimized for retail commerce with physical product shipping and digital fulfillment. However, the travel and hospitality industry has fundamentally different requirements:

1. **Time-bounded inventory** - Availability varies by date, not just stock levels
2. **Complex routing** - Pick-up/drop-off locations, one-way fees, depot networks
3. **Rules-heavy booking** - Eligibility (age, license), minimum stays, lead times
4. **Quote lifecycle** - Price holds with TTL, repricing triggers, deposit flows
5. **Fee structures** - Per-day vs. per-rental pricing, post-trip charges, security deposits
6. **Insurance tiers** - Multiple coverage options with different deductibles
7. **Compliance** - VAT handling, multi-party fulfillment, invoice issuers

Attempting to overload existing retail fields (e.g., treating dates as "variants" or depots as "addresses") creates ambiguity and harms discoverability.

---

## Goals

1. **Add a portable `travel.*` namespace** that:
   - Encodes per-date availability, depot networks, and route matrices
   - Captures eligibility requirements, insurance tiers, and security deposits
   - Expresses fee/tax math deterministically with clear pricing context
   - Supports quote lifecycle states and webhooks
   - Enables add-ons with per-date availability

2. **Maintain backward compatibility**:
   - Purely additive extension via JSON Schema composition
   - No modifications to existing ACP core schemas or endpoints
   - Agents may ignore the `travel` namespace if not applicable

3. **Avoid vendor lock-in**:
   - Keep vendor-specific fields (e.g., `ic.*`, `airbnb.*`) out of the core spec
   - Provide example vendor overlays in `examples/vendor/` only

4. **Enable agent integration**:
   - Clear separation between feed metadata and checkout context
   - Well-defined repricing triggers
   - Lifecycle webhooks for quote holds and booking confirmations

---

## Design

### Architecture

The extension introduces three new JSON Schema documents following JSON Schema Draft 2020-12:

1. **`schema.travel.common.json`** - Defines all travel-specific types (dates, depots, fees, policies, etc.)
2. **`schema.travel.feed.json`** - Composes common types into a `travelRoot` definition for product feeds
3. **`schema.travel.checkout.json`** - Attaches travel context to checkout sessions

### Core Types

#### Temporal

- **`dates`** - Start/end date pair (ISO 8601 date format)
- **`stay_rules`** - Minimum/maximum nights, lead time requirements
- **`availability_calendar`** - Per-date, per-depot unit availability with optional blackout flags

#### Location & Routing

- **`depots`** - Pick-up/drop-off locations with coordinates, hours, after-hours policies
- **`one_way_matrix`** - Allowed/disallowed routes with fees and constraints

#### Eligibility & Risk

- **`eligibility`** - Minimum age, license years, country whitelist
- **`insurance_options`** - Tiered coverage with price basis (per-day/per-rental) and deductibles
- **`security_deposit`** - Amount, method (card hold/cash/transfer), release policy

#### Pricing & Fees

- **`fee_lines`** - Itemized fees (preparation, cleaning, one-way) with taxable flag and application timing
- **`tax_lines`** - Jurisdiction-specific rates with VAT inclusion indicator
- **`mileage_policy`** - Included distance and overage pricing
- **`pricing_context`** - Timestamp, expiry, and repricing triggers

#### Quote Lifecycle

- **`quote`** - State machine (none/held/expired/confirmed/cancelled), TTL, payment deadline
- **`hold_ttl_seconds`** - Maximum hold duration (30s - 2hr)

#### Fulfillment & Compliance

- **`fulfillment_party`** - Merchant ID and type (owned fleet vs. marketplace)
- **`compliance`** - VAT country, invoice issuer, KYC requirements
- **`payout_split`** - Platform/host revenue share (for marketplaces)

#### Add-ons & Policies

- **`addons`** - Optional extras (bedding, GPS, bike rack) with per-date availability
- **`policies`** - Fuel, cleaning, pet policies with associated fees

#### Metadata

- **`photos`** - Images with semantic roles (exterior, interior, kitchen, etc.)
- **`review_summary`** - Average rating, count, last review date
- **`capabilities`** - Tags (sleeps-4, manual-gear, wifi, etc.)
- **`terms_urls`** - Links to merchant, platform, and insurance terms

---

## Integration Patterns

### Feed Attachment

Product feeds include the `travel` namespace at the root level:

```json
{
  "id": "camper-123",
  "title": "Active Bunk 4 — Barcelona",
  "price": "631.40 EUR",
  "travel": {
    "dates": { "start": "2025-10-08", "end": "2025-10-15" },
    "depots": [{ "id": "BCN", "name": "Barcelona", ... }],
    "quote": { "id": "q_123", "state": "held", "ttl_seconds": 900 }
  }
}
```

### Checkout Attachment

Checkout sessions include travel context:

```json
{
  "session_id": "sess_123",
  "context": {
    "travel": {
      "dates": { "start": "2025-10-08", "end": "2025-10-15" },
      "depots": [...],
      "quote": { "id": "q_123", "state": "held" }
    }
  }
}
```

### OpenAPI Composition

The `openapi.travel_extensions.yaml` spec defines:

- **`TravelRoot`** schema referencing the feed namespace
- **`CheckoutStateWithTravel`** using `allOf` to compose with base ACP checkout
- **`TravelLifecycle`** callbacks for webhooks

No new paths are introduced; the extension purely adds schema components.

---

## Webhooks

Recommended lifecycle events:

| Event | Trigger | Data |
|-------|---------|------|
| `QUOTE_HELD` | Price held with TTL | Quote ID, expiry |
| `QUOTE_EXPIRED` | TTL elapsed without payment | Quote ID |
| `BOOKING_CONFIRMED` | Payment completed | Booking ID, confirmation details |
| `BOOKING_CANCELLED` | Cancellation processed | Booking ID, refund status |

Webhook payloads follow ACP webhook conventions with `event` and `data` fields.

---

## Backward Compatibility

This extension is **purely additive**:

- ✅ No changes to existing ACP schema IDs or definitions
- ✅ No modifications to core ACP endpoints
- ✅ `additionalProperties: true` allows `travel` namespace coexistence
- ✅ Agents not implementing travel can ignore the namespace
- ✅ No breaking changes to version `2025-09-29`

---

## Alternatives Considered

### 1. Overload existing retail fields

**Rejected**: Ambiguous and breaks semantic clarity. Treating dates as variants or depots as addresses violates domain modeling principles.

### 2. Merchant-specific extensions

**Rejected**: Harms discoverability and interoperability. Each merchant implementing custom schemas fragments the ecosystem.

### 3. Separate travel protocol

**Considered**: Would avoid any potential conflicts but sacrifices the benefits of ACP's existing infrastructure (auth, idempotency, payment delegation, webhooks).

**Decision**: Namespace composition provides the best balance of separation and reuse.

---

## Security & Compliance

### PCI Compliance

No sensitive payment data (PAN, CVC) is introduced. Payment tokens remain delegated per existing ACP patterns.

### Data Privacy

- Driver eligibility data is declarative (min age, license requirements)
- No PII collection beyond standard buyer information
- Security deposit amounts are informational; actual holds use PSP mechanisms

### Tax & Invoicing

- `tax_lines` support jurisdiction-specific rates and VAT inclusion flags
- `compliance.invoice_issuer` identifies the legal entity for tax purposes
- Merchants remain responsible for tax calculation and remittance

---

## Rollout Plan

### Phase 1: Foundation (Current PR)

- ✅ Land JSON Schemas (`schema.travel.*.json`)
- ✅ Land OpenAPI components (`openapi.travel_extensions.yaml`)
- ✅ Add examples (`examples.travel.*.json`)
- ✅ Add vendor overlay samples (`examples/vendor/ic.*.json`)
- ✅ CI validation via Ajv
- ✅ RFC documentation

### Phase 2: Adoption

- Evangelize via travel merchant outreach
- Publish integration guides and agent examples
- Collect feedback from early adopters
- Iterate on missing fields or edge cases

### Phase 3: Stabilization

- Promote from `draft` to `stable` after 3+ production implementations
- Consider versioning strategy for breaking changes (if needed)
- Explore additional travel verticals (hotels, tours, flights)

---

## Open Questions

1. **Should we standardize cancellation policy encoding?** (Currently free-text in terms URLs)
2. **Should `depots` support nested address objects?** (Currently lat/lon only)
3. **Should we add `occupancy` for hotels/hostels?** (Not in v1 scope but could extend)
4. **Should `quote.state` include `pending_payment` vs. `held`?** (Current states may be insufficient)

---

## Success Metrics

- **Adoption**: 3+ merchants implementing the namespace in production
- **Agent support**: 2+ AI agents integrating travel bookings via the extension
- **Feedback**: Positive community response and minimal breaking change requests
- **Interoperability**: Vendor overlays demonstrating clean separation

---

## References

- [ACP Core Spec](https://agenticcommerce.dev)
- [OpenAI Commerce Documentation](https://developers.openai.com/commerce/)
- [Stripe Agentic Commerce](https://docs.stripe.com/agentic-commerce)
- [JSON Schema Draft 2020-12](https://json-schema.org/draft/2020-12/schema)
- [OpenAPI 3.1.0 Specification](https://spec.openapis.org/oas/v3.1.0)

---

## Appendix: Example Use Cases

### Use Case 1: Campervan Rental

**Scenario**: User books a campervan from Barcelona to Madrid for 7 days.

**Flow**:
1. Agent queries feed with `dates` and `depots` filters
2. Merchant returns products with `travel.availability_calendar` and `one_way_matrix`
3. Agent selects vehicle, creates checkout session with `travel` context
4. User selects insurance tier (premium) and add-ons (bedding kit)
5. Merchant reprices based on `pricing_context.reprice_required_on`
6. Agent completes payment, receives `BOOKING_CONFIRMED` webhook
7. User receives confirmation with depot details and terms URLs

### Use Case 2: Hotel Booking

**Scenario**: User books a hotel room for 3 nights in Lisbon.

**Travel namespace adaptation**:
- `depots` → Single hotel location
- `stay_rules.min_nights` → 1
- `addons` → Breakfast, parking, spa access
- `eligibility` → N/A (no driver requirements)
- `fulfillment_party.type` → "marketplace" (if aggregator)

### Use Case 3: Multi-Day Tour

**Scenario**: User books a 5-day hiking tour with guide.

**Travel namespace adaptation**:
- `dates` → Tour start/end
- `depots` → Meeting point location
- `addons` → Equipment rental, extra meals
- `policies.cancellation_policy` → Via terms URLs
- `capabilities` → ["group-tour", "difficulty-moderate", "english-guide"]

---

## Changelog

- **2025-10-15**: Initial draft created
- **2025-10-15**: Added use case examples and open questions
