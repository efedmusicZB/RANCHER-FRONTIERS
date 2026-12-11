# Ranch Life · RF-0.6.0

## Your first month

Mara sets a place for your partner when you adopt and at the start of each four-week month. Check the forecast on each bowl. The free kelp broth eases fatigue, honey cakes favor a curious partner and capstan hash favors a bold one. A honey pear from your pack is a weekly treat. You can always start a month with an empty purse.

Choose a drill at the Ranch desk to see its benefit and fatigue cost before committing. Mara speaks up when fatigue reaches 36. Rest or continue with that information. Training, resting, an official cup result and a completed expedition each spend a week. Shopping, breakfast, a practice bout and time together in the yard leave the calendar alone.

## Your first outing

Choose **Adventure**. You start in your own yard with the Mon you raised. Pet or talk to your Mon through the nearby partner prompt. Some larger forms can carry you, and your partner can investigate nearby landmarks. Walk or use the route book to approach the Windlass gangway. A new career can land at Brinewake. Find the second bell, show Kit what you heard and calm the guardian to reopen the passage to Fernwake. The inland ports open as you resolve their local stories.

Look at the LIFE in your partner tag before accepting a wild challenge. The outfitter sells Tideleaf wraps for six coins. Use one between encounters through **Field journal → Trail pack** to restore up to 45 LIFE. The first wild victory of an outing pays eight coins. A retreat carries the damage back to the trail. Reloading mid-bout brings you back ashore with the LIFE already lost. A field defeat brings the crew home. Returning settles the expedition once and the next outing starts fresh.

An RF-0.5.0 career saved ashore resumes at its existing destination. The first load gives the field partner full LIFE because that release recorded no endurance value. A fresh career gets one wrap. Existing inventory and earned purchases carry over. The separate sandbox and portable JSON saves still use the existing namespaces.

## Physical phone check

1. Open the existing Pages URL, then check **Field journal → Controls & sound** for RF-0.6.0. If an older installed copy offers a restart, return to the Ranch, export a backup if desired and apply the update.
2. In portrait, serve breakfast and train. Check that you can see the partner’s reaction, read the result and reach the next action one-handed.
3. Select **Adventure**, greet your partner and approach the gangway. Rotate to landscape, sail to Brinewake and take some damage in an ordinary bout. Call your partner back.
4. Lock and unlock the phone. Check the partner’s remaining LIFE, use a wrap and compare the next bout’s opening LIFE. Return, check the week, close the app and reopen from the Home Screen offline.

## Release checks

Build both editions with `node tools/build.mjs`. All 35 logic tests passed. Run them with `node --test tests/*.test.cjs` to check calendar, destination access, quests, saves and endurance. Run the browser journeys with Python Playwright and Chromium.

- `python tests/play_ranch_life.py` plays through month two with touch input at 390 × 664. It covers physical boarding, the Echo discovery, reloading during a bout, retaining LIFE and spending one wrap. [Run record](evidence/ranch-life-touch.json)
- `python tests/play_trail_partner.py` checks all six gangway routes in the sandbox, then pets, talks, rides, dismounts and sends a partner to investigate. A prepared post-harbor sandbox career sails on to Fernwake with the same partner, expedition and remaining LIFE.
- `python tests/play_pocket_update.py` verifies migration from the published Pocket Ranch build, rejection of a partially uploaded release, safe restart and offline continuation. `python tests/play_pocket_gestures.py` checks touch cancellation and a landscape sheet scroll.
- Firefox opened the standalone from disk at 1280 × 720 with networking disabled, built the Tidepool Nursery and recovered the identical career after a full browser restart. [Run record](evidence/ranch-life-firefox.json)
- Linux WebKitGTK completed the week-three coastal journey at 390 × 664 using WebDriver mouse input with the touch layout enabled. [Run record](evidence/ranch-life-webkit.json)
- [Ranch desk](evidence/ranch-life-desk.png) · [Brinewake](evidence/ranch-life-brinewake.png) · [Duel](evidence/ranch-life-duel.png)

The designer previously played FRONTIERS on an iPhone. This release needs a fresh physical pass in Safari and installed mode, particularly for thumb reach and the framing of large partners. The food values, prices, rideable forms and LIFE recovery are provisional tuning.
