# Cookie's Learning Burrow v3: plan

## Rules for every phase
- Existing progress is never reset. New save fields have safe defaults and are handled by `api/_merge.js`.
- Purchases use carrots only. No real money.
- Satisfying, not compulsive: no random loot boxes, no gambling, no penalty for taking a day off.
- One file app, no new dependencies.

## Part by part

| Part | Before | v3 (this release) | Later ideas |
|---|---|---|---|
| Subjects | Maths, English, Science (Year 2 plus stretch) | Add **Year 3 & 4** and **OC Prep** worlds | Year 5 extension, NAPLAN practice |
| Maths | Year 2 topics, tables | Place value, 3 and 4 digit sums, x and ÷, fractions, money, area and perimeter, time, data, rounding | Measurement lab, angles with pictures |
| English | Year 2 | Grammar, punctuation, homophones, synonyms and antonyms, reading passages | Longer comprehension sets, spelling lists by pattern |
| Science | Year 2 labs | Year 3 & 4 facts: matter, living things, forces, Earth and space | Interactive labs for Year 3 & 4 |
| OC Prep | none | Mathematical reasoning, thinking skills, reading comprehension, vocabulary analogies | Timed mock tests, score history |
| Lessons | one worked lesson | **Lesson Library**: how-to cards with worked examples, each leading to practice | Step by step animations |
| Games | 5 | 9: Bubble Burst, Carrot Stack, Carrot Merge, Cookie Says | Burrow racing, word games |
| Shopping | burrow, clothes, pets, rooms, garden | **Magic Shop**: page looks, answer effects, sound packs, titles. Each one visibly changes the app | Seasonal items |
| Feedback | confetti, sounds | Carrots fly to the counter, combo banners | Daily surprise animation |
| Look | sticker style | New home strip, world cards, softer gradients, richer tiles | Illustrated world map |
| Progress | stars, ranks, medals | Titles, collection counter | Parent view per subject |
| Safety | sync and backups | Merge support for the new fields, question self-check | Automated test file |

## Done in v3.1
- Much larger question banks for analogies, odd one out, grammar, science and reading.
- Levels 1 to 3 for adding, times, rounding and number patterns.
- A picture and a worked "try one" in every lesson.
- A face for each squishy shape, and phone layout fixes.

## Build order
1. Save and merge fields.
2. Question generators and passages, checked by sampling thousands of questions.
3. Subject worlds, lessons, Magic Shop, effects.
4. Games.
5. Look and layout.
6. Browser check, then push.
