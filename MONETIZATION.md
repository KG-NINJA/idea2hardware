# Monetization policy / 収益化方針

## Current state / 現在の状態

- Basic discovery, comparison and Markdown/JSON export remain free.
- Active: one optional donation link to the maintainer's existing Buy Me a Coffee page: https://buymeacoffee.com/kgninja. It is a direct external link, opened only by the visitor. The URL contains no idea text or personal data.
- Optional affiliate link: Seeed Studio XIAO selector, only for a matching microcontroller-board role. The link is labeled and may generate commission on qualifying purchases. No affiliate URL is written to design exports. This is a category link, not an approved part.
- Optional first-party resource: [Device Integration Failure Atlas — Voice Pilot](https://buymeacoffee.com/kgninja/e/609826), shown only with voice-terminal designs. Content and checkout are handled by the existing store. Not a component recommendation or a prerequisite to using the free tool. No store link in design exports.
- Inactive: DFRobot product-level affiliate links. No account approval or issued product links are configured. Generic role-only BOMs cannot show a DFRobot link.
- Inactive: sponsored rankings and analytics-based advertising.
- 基本の探索・比較・保存は無料です。関連する設計にだけ任意の広告リンクを表示します。適合を保証する部品一覧ではありません。

## Rules / 運用ルール

1. Commercial relationships must never change discovery results, architecture ordering, safety warnings or component review.
2. Monetized links must be visually disclosed, direct HTTPS links and use the sponsored noreferrer link relation where supported.
3. Outbound URLs must not contain the user's idea, exported design, personal data or per-user identifiers. Fixed affiliate tracking parameters are allowed only inside a reviewed static URL in source control; runtime input is never concatenated into a link.
4. Do not add analytics beacons, hidden redirects or server-side storage for monetization measurement. Use only the external merchant, affiliate-network or donation-platform dashboard.
5. Internal clicks, exports and verbal interest are not revenue. Revenue requires external settled payment or commission evidence and independent reconciliation before it is reported.
6. BOM entries remain roles with unknown exact parts (part:null). Do not present procurement links as compatibility approval or a complete shopping list.

## Activation gates / 有効化の条件

### Affiliate procurement links

Before activation, document the approved program, exact destination, disclosure wording, revenue owner and reconciliation source. Link only to appropriate category or search pages until exact parts are independently reviewed. Do not let compensation affect ordering.

DFRobot supports product links only. Enable only after the affiliate account is approved and independent review confirms the issued static product URL, eligible listing, disclosure and reconciliation. Require the design to already identify the same manufacturer and exact SKU on technical grounds. Do not populate a generic BOM, substitute parts, or reuse the Seeed role filter to show an ad. Keep URLs out of both exports. See the [DFRobot affiliate rules](https://www.dfrobot.com/affiliates).

### Paid digital reports or templates

A paid product must add value beyond the free export, such as independently reviewed checklists, reproducible test procedures or curated examples. The sales page must state what is unverified, what is included, refund/cancellation terms and that wiring or powering remains prohibited without qualified review. Real payment setup and sales approval are separate operations.

### Sponsorship

A sponsorship must be labeled, must not affect technical content, and must not copy user input into the sponsor destination. Reject sponsors whose products conflict with the safety policy.

## Measurement / 計測

Measure the funnel with aggregate, non-sensitive events only: discovery completions, design exports, outbound commercial-link clicks reported by the destination platform, completed external payments and settled commission. Do not treat any click or export as revenue.
