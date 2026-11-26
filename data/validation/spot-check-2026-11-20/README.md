# Spot-check kit (19 components, seed 2026)

Each file in `items/` holds the rules (the four conditions under which Angular checks an OnPush view and the four labels) followed by one component: its class, its template, its base classes, the services it injects from the same repository and a parent that renders it. Read the component and decide: **ready**, **probable**, **blocked** or **unknown**. Write the label and one sentence into `answers.csv`. Do not open `key/` until you are done; it holds the tool's verdicts and evidence.

Scoring: `node scripts/spot-check-score.mjs data/validation/spot-check-2026-11-20` prints your agreement with the tool, item by item, with the tool's evidence next to your reason. Two to four minutes per component is typical; 20 components take about an hour.

## The author's reading (2026-11-22)

The author of the tool read all 19 items and reported agreement with the tool's verdict on every one. The labels are in `answers-author-2026-11-22.csv` and the scored table in `score-author-2026-11-22.md`; they were confirmed as a set after the reading, not written item by item before `key/` was opened, and the author wrote the rules the tool applies. Treat them as a check that the kit works, not as an independent audit. `answers.csv` stays blank for the next reader.

## Third-party code

The files in `items/` quote code from the 12 repositories below, at the commits linked here and in `manifest.csv`. Those excerpts remain under their original licenses, not under this repository's MIT license; each repository's license file is at the linked commit.

| Repository | License | Items | Commit |
|---|---|---|---|
| [Raphiiko/OyasumiVR](https://github.com/Raphiiko/OyasumiVR/tree/c3e0c2647b5c907dbbebd3587ef72eb11f3ffaff) | MIT | 1 | `c3e0c26` |
| [ffalt/mah](https://github.com/ffalt/mah/tree/c89a66d2e343a9b438eac90c9a948bcee76439a9) | MIT | 2 | `c89a66d` |
| [Chocobozzz/PeerTube](https://github.com/Chocobozzz/PeerTube/tree/53928dd6242afb8f0d5cdd48ac20b3608342ab24) | AGPL-3.0 | 1 | `53928dd` |
| [super-phenix/console-ui](https://github.com/super-phenix/console-ui/tree/197c9c67982d18910297a99a10687f9725bc7f3d) | Apache-2.0 | 2 | `197c9c6` |
| [doubtfire-lms/doubtfire-web](https://github.com/doubtfire-lms/doubtfire-web/tree/9cf013109391f81ae2bba8dadfda5ee81c071149) | AGPL-3.0 | 3 | `9cf0131` |
| [pangular-inspector/devtools](https://github.com/pangular-inspector/devtools/tree/8db4ea0a0fb2093cb3f165390e45a0f37e68975f) | MIT | 3 | `8db4ea0` |
| [Zefling/classement-client](https://github.com/Zefling/classement-client/tree/9ecdc8231e9320d7611c800879b6c6d8835eb820) | GPL-3.0 | 1 | `9ecdc82` |
| [OpenRailAssociation/netzgrafik-editor-frontend](https://github.com/OpenRailAssociation/netzgrafik-editor-frontend/tree/70e777fa44b058fdcfa2af1138c9c54c08d98499) | Apache-2.0 | 2 | `70e777f` |
| [webern-unibas-ch/awg-app](https://github.com/webern-unibas-ch/awg-app/tree/9f7446aa40a6676267f3e9c2283fec1bccdb676a) | MIT | 1 | `9f7446a` |
| [denis-martin/swadit](https://github.com/denis-martin/swadit/tree/f1eb1ce210283892adc494d4dc3eb9f5ffa0d857) | GPL-3.0 | 1 | `f1eb1ce` |
| [Oussemasahbeni/spartan-admin-dashboard](https://github.com/Oussemasahbeni/spartan-admin-dashboard/tree/a7ed735279ecc0ac8899803098e9a101b022b3d1) | MIT | 1 | `a7ed735` |
| [apache/fineract-backoffice-ui](https://github.com/apache/fineract-backoffice-ui/tree/2cae8e6ff208684b8e7759064aa15434f8b5d486) | Apache-2.0 | 1 | `2cae8e6` |
