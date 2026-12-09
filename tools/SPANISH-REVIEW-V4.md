# Spanish localization V4 — trainer reference review

Apply over V3. No runtime files changed; Spanish remains disabled.

- Original IRES and IPKS Spanish text archive CRCs verified by the supplied extractor. 813 BW2 and 737 HGSS trainer records, plus BW2 PWT text banks.
- 471 standalone trainer-name slots matched against BB2 English labels and class IDs (428 article-ID matches, 43 consistent label/class matches without article ID). These are candidates, not proof that all BB2 IDs equal original IDs. No global name replacements.
- 375 newly populated grouped target fields, 161 corrected previously populated grouped target fields, 221 contextual trainer overrides (64 fill missing grouped targets, of which 16 already had V2 contextual drafts). 16 contextual overrides supersede earlier contextual drafts.
- 551 grouped Explore Zone title corrections, 17 contextual title corrections; exact article reference and English title required. No tracking key, ID or reference modified.
- 97,521/98,606 grouped targets populated; including distinct contextual drafts and HTML review, 98,354/98,606 have a proposal, 252 still missing. These counts measure coverage, not linguistic approval.
- 618 unmatched review rows include previously translated names, composite labels, custom BB2 characters, Johto and PWT. Do not equate this with the 252 missing target fields.
- Original English HeartGold and Black 2 text banks are needed for direct EN/ES alignment of HGSS and PWT and to independently verify BW2 IDs. Do not infer HGSS IDs from BB2.
- Apply per-slot trainer overrides after V2 contextual overrides; zone overrides after grouped zone titles. These files are review-only until runtime integration.

Validation: workspace validate, existing FR/EN/IT i18n validator, data validator, asset fingerprint check, exact source checks for new overrides, all 102 supplied docs files unchanged. No browser validation or linguistic approval yet.
