# Spanish localization V5 — aligned original EN/ES trainer banks

Apply over V4. Spanish is still disabled. No runtime files changed.

## Reference validation

- Four original ROM text-bank CRC checks reported successful by the extractor. The original trainer-data SHA-256 values match across languages for each game. All 813 BW2 and 737 HGSS records align on trainer ID, class ID, party size and name-bank index. 128 PWT name/class entries align by bank index.
- Independently checked all 471 V4 name matches against the original English and Spanish banks. BB2 IDs are not assumed to be original IDs. HGSS matches use exact English name/class and Johto context; BW2 uses exact name/class and, when available, consistent article IDs. PWT ordinary names are not used to translate unrelated major characters (e.g. Magno is not the ordinary PWT NPC Maxie).
- 834 name/display candidates reconciled, including previously matched rows, 259 whose effective value changed or was previously absent. 299 grouped section target changes, 132 additional contextual section overrides, 309 grouped zone title changes, 10 additional contextual zone overrides. No conflicts in the proposed slot mappings. Exact source strings and placeholder checks passed; all 834 recorded candidates resolve to their expected values.
- Additional character references: WikiDex URLs are recorded in the per-slot report. Spanish (Spain) is preferred. Rosa/Écho is Nanci (original BW2 IDs 363–365); the two protagonist Dawn/Aurore entries use Maya, not a literal translation. Two ordinary NPCs called Aurore in French remain unverified and retain that proper name. Bob is ambiguous in the original BW2 banks; March, Hazel and Polka have no confirmed match in the supplied banks. These four names remain English (10 slots). These 12 fallback slots are explicitly recorded, not claimed as official Spanish names.
- 251 unmatched review rows remain, including aggregate facility labels, custom BB2 characters, and already populated candidates. They are not missing translation targets and should not be represented as independently ROM-verified.

## Coverage and integration

97,751/98,606 grouped target fields populated. Including per-slot context overrides and 16 separately reviewed HTML texts, all 98,606 target fields have a candidate or explicit retained-name fallback. No linguistic approvals are implied. The grouped validator alone will still report missing entries where a single shared value is not safe.

Apply V2 contextual overrides, then V4, then V5. For zone titles apply V4 then V5 overrides after grouped values. `spanish-trainer-v5-report.json` records sources, changes and explicit fallback slots; `spanish-trainer-v5-unresolved.tsv` is the review queue. `spanish-v5-remaining.tsv` contains only the header because no target is missing a proposal after contextual and HTML review. Do not copy review-only files into runtime directly or mark all rows approved automatically.

Validation: workspace validator, existing FR/EN/IT i18n validator, gameplay data validator, asset fingerprint check, exact source and placeholder checks for V5 overrides, all 102 supplied docs files byte-identical to original. No browser validation or native-speaker review. Next step: integrate the ES candidate pack into a local preview, test the full UI and save/progress compatibility, then review and enable.
