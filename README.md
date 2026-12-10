# Jeopolitik Sözlük

A static, Turkish-first (TR/EN) glossary of geopolitics terms, 53 entries, each with a mini-map.

- Alphabetical index with Turkish collation (Ç, Ğ, İ, Ö, Ş, Ü), accent-insensitive instant search, category filters
- One page per term via hash routing (`#/montro-sozlesmesi`)
- Inline maps: d3@7.9.0, world-atlas@2.0.2 (`countries-50m`) and topojson-client@3.1.0, loaded from jsDelivr
- TR/EN toggle, random-term button, mobile-first, keyboard accessible (press `/` to search)

## Run locally

```
python -m http.server 8789
```

then open http://localhost:8789/. No build step. Map data needs network access to jsDelivr.

## Data

`data/terms.json`: each entry has `slug`, `term` (tr/en), `category` (treaty, concept, place, org), `definition` (tr/en), `map` (`highlight`, `context` as world-atlas country names, `points`, `bbox`), `related` slugs, `sources` (1-2 URLs) and an optional `contested` flag. All source URLs were checked to return HTTP 200. Facts for the contested and numeric entries were checked against the cited pages; where a figure could not be confirmed it was left out.

## Licence

- Code (`index.html`, `css/`, `js/`): MIT, see `LICENSE`.
- Content (`data/terms.json`): CC BY-SA 4.0, because some wording is derived from Wikipedia.

## Least certain entries

Review these first; they involve fast-moving or disputed facts.

1. `kurt-bolgeleri`: the status of north-eastern Syria has changed repeatedly since 2024; the text is deliberately general.
2. `kibris`: summarises two incompatible narratives; phrasing of the current positions (federation vs. two states) may need updating.
3. `karabag`: the 2023 exodus is described by the two sides in different terms; the wording is balanced but sensitive.
4. `zengezur-koridoru`: the August 2025 TRIPP arrangement is recent, details may have moved on.
5. `mavi-vatan`: attribution of origin (Gürdeniz, 2006) differs between sources.
6. `ege-uyusmazliklari`: legal positions are summarised; individual claims (e.g. demilitarisation) are contested.
7. `brics`: membership and "partner" status changed several times in 2024-2025 (Saudi Arabia, Turkey).
8. `heartland-teorisi`, `rimland`, `balkanlasma`: highlighted countries are approximate illustrations.
9. `schengen`, `nato-madde-5`, `sio`, `turk-devletleri-teskilati`: membership lists are as of 2025 and can change.
10. Some Turkish Wikipedia articles do not exist under the expected title; those entries cite English Wikipedia only.

Made with Claude. https://tugrulcan.com/
