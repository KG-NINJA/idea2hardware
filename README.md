# Idea2Hardware

**Imagine It. Discover It. Build It.**

電子工作が初めてのソフトウェアエンジニア向けの設計支援ツールです。
「カメラなしで犬が玄関に近づいたら教えて」と入力すると、赤外線の変化や距離、
床への圧力など、観測できる現象から方法を比較できます。動きだけでは愛犬と断定できません。

For software engineers who can write code but are new to electronics.
Describe the outcome, explore ways to observe it, compare approaches and
save an unverified design draft. This is not a component store.

## 起動 / Run

Use Node.js 20 or newer. No package installation, keys or account required.
From the repository root:

    node --test tests/*.test.js
    node build.js

Open **dist/index.html** directly in a modern browser. Alternatively serve
only that directory locally with Python 3:

    python3 -m http.server 8080 --bind 127.0.0.1 --directory dist

Open http://127.0.0.1:8080. Choose English in the header to switch from
Japanese. Try “Where is that noise coming from?” Review what is inferred,
choose an approach, read the safety warning and acknowledge it to save Markdown
or JSON. Technical detail, field names and report templates are English;
the original idea is retained. A second selection replaces the first.

## 対応範囲 / What it covers

- Approach, presence, room comfort, sound direction, water contact, machine
  completion, plant watering, opening duration, sound events and temperature.
- 19 research methods connected by 136 concepts and 170 relationships.
  Compare hardware families, complexity, estimated cost, power, privacy and
  limitations. Inspect reference URLs and the scoped graph in the export.
- Local Japanese and English rules infer goals before matching component
  vocabulary. The optional browser LanguageModel API is offered only when
  already available and requires opt-in and a supported browser/device.
  It can suggest labels, never specifications. No remote fallback or model
  download. API support, permissions and language quality vary.
- Reference: Open AI Voice Pod. ReSpeaker Lite A/B and a separate array concept
  C are not interchangeable. No speaker or pin assignment is approved.

## 制限 / Limits

Rules can miss negation, intent, multiple constraints and unsupported physical
conditions. Review exclusions; stop on a mismatch. Approaches are alternatives,
not a complete combined system. No pricing feed, live procurement, component
approval, safe pinout, simulation or physical validation. Technical sources are
examples, not evidence that a design works. The browser never operates hardware.

**配線・通電は禁止です。** These drafts are advisory only. No guarantee of
electrical or software compatibility, function, safety, availability, lifetime
or manufacturing results. Do not build, connect or energize from these drafts.
High voltage, batteries, high current, heat and moving machinery require
qualified engineering review. Not for safety-critical or emergency use.

## プライバシー / Privacy

入力は端末内で解析し、アプリから外部に送りません。保存するファイルには入力文が含まれます。
No login, analytics, application storage, upload, automatic publication,
camera, microphone, checkout or API proxy. Normal requests for the page
reach the host, which may log network metadata. Only user-opened external
links visit third parties; their terms apply. An optional support link is a
direct external donation page; no idea text is included, commercial
relationships never affect rankings. Where a design lists a microcontroller board, the separate labeled Seeed Studio XIAO selector link is optional and may earn a commission. It is not an approved component recommendation. See [Monetization](MONETIZATION.md). The browser, its features,
extensions and downloaded files are under your control. Do not enter secrets.
Cloud and sensor descriptions refer to hypothetical devices, not this app.

## Development

The deterministic build bundles the classic scripts in src and the reference
index. Run it in a clean workspace. For static hosting use only the generated
HTML and the accompanying _headers policy on a host supporting that format.
Never serve the project root. No runtime or build packages are required.
Schemas describe the [draft](schemas/design.schema.json) and [component
suggestion](schemas/component.schema.json). Unknown exact parts remain null.

[Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Monetization](MONETIZATION.md) ·
[License](LICENSE) · [Attribution and rights](NOTICE.md)
