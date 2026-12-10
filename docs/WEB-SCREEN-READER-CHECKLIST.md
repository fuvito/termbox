# TermBox on the web: screen reader check

For the owner's VoiceOver (Mac and iPhone) and NVDA (Windows) pass. Write what you hear in the Notes column; anything missing, doubled or wrong is worth a line. Address: https://www.fuatyazar.com/termbox/web

How to run VoiceOver: **Cmd + F5** turns it on and off, **Control** stops speech. The VO key is **Control + Option**: VO + Right/Left Arrow moves, VO + Space activates, VO + U opens the rotor, VO + Cmd + H jumps to the next heading. In Safari turn on Settings > Advanced > "Press Tab to highlight each item on a webpage". iPhone: Settings > Accessibility > VoiceOver; swipe right/left to move, double-tap to activate.

Tested with: ______________ (device, browser, date)

## Search screen

| # | Check | OK | Notes |
|---|---|---|---|
| 1 | First Tab says "Skip to content"; activating it lands in the page | | |
| 2 | The three header buttons are named (Browse all terms A–Z, Manage sources, More) | | |
| 3 | The search box is announced as "Search terms" | | |
| 4 | Term / Definition is announced as a choice between two, with the selected one named | | |
| 5 | Typing "llm" announces the number of results | | |
| 6 | Each result reads as a button with the term, its full form and the start of the definition | | |
| 7 | Activating a result moves focus to the term name; Tab then reaches Copy, Edit and Delete | | |
| 8 | Copy says "Copied to clipboard" | | |
| 9 | Escape returns to the result in the list | | |
| 10 | A search with no results says so | | |

## Other screens

| # | Check | OK | Notes |
|---|---|---|---|
| 11 | Glossaries: each row's buttons say which glossary they belong to ("Delete source: AI / ML") | | |
| 12 | Add term dialog: focus is inside, Escape closes it, focus returns to the button | | |
| 13 | Delete confirmation: the question is read, Cancel has focus first | | |
| 14 | Browse A–Z: letter buttons are named "Jump to A"; the list is grouped under letter headings | | |
| 15 | Settings: the choices (theme, text size) say which one is selected; storage status is read | | |
| 16 | Help: the contents links move into their section | | |
| 17 | Rotor (VO + U) > Headings shows a sensible outline on every screen | | |
| 18 | Toasts (such as "Copied") are announced without moving focus | | |
| 19 | Backup, restore and PIN dialogs: every field has a name, errors are read | | |

## Embedded search (https://www.fuatyazar.com/termbox/developers)

| # | Check | OK | Notes |
|---|---|---|---|
| 20 | The frame is announced with its name ("Glossary search") | | |
| 21 | Inside it: search, results, an opened term and Copy all work as above | | |
| 22 | Search / A–Z switch is announced as a choice | | |

## On a phone

| # | Check | OK | Notes |
|---|---|---|---|
| 23 | Repeat checks 1–10 in the phone layout (one screen at a time) | | |
| 24 | After opening a term, VoiceOver focus is on the term name and Back is reachable | | |

## Dark mode and text size

| # | Check | OK | Notes |
|---|---|---|---|
| 25 | Repeat two or three checks in dark mode and at the largest text size | | |
