# Mira design rules

Agreed in December 2026. Read this before designing or changing any page.

Working example of every rule: https://claude.ai/artifact/PMYoUcEijNCQLM2eyHxMjX

## Layout

- **No plain column forms.** Never stack bare labels and outlined boxes in one narrow column on an empty page.
  - Sign-in, sign-up and reset: a scene on one side, the form on the other.
    The scene must tell what the page is for and answer the form: a cottage lights up and opens, a tree grows, a letter is sent. Never leave an empty backdrop. Consent boxes don't trigger anything, so nobody is nudged to agree.
  - Feedback and first messages: one writing box on the hills, with things to tap.
  - Profile and My account: a header with the person's picture, then grouped panels side by side.
  - Settings: groups with a title and one line of help, then rows with the control on the right.
- Use sliding switches, plus and minus buttons, and tappable choices before typing.
- A save bar appears only when something has changed.
- Use the width on a computer. On a phone, everything becomes one column with a menu at the bottom.
- Every page must work from 50% to 400% browser zoom. In a window with little height, the menu moves up under the logo and Pip leaves the chat, so the words keep their room.

## Look

- Keep the blue, the mint and Figtree. Colours and sizes come from `src/shared/theme/tokens.css`, never typed into a page. The style check refuses them anywhere else.
- Night must feel as soothing as day: indigo to plum with warm lamp light. No heavy green blocks, no charcoal.
- The logo reads as a brain first and a tree second.
- Admin pages: a console with live charts, never bare numbers. Pale by day, glowing by night.

## Motion

- Nothing pops in. Things arrive, leave and change gradually.
- Day and night change slowly on every page, admin included, while everything else keeps moving.
- Pip takes things out, uses them and puts them away.
- Anything people can touch moves the way their hand moves, stays with it, then settles by its own weight.
- Every effect has an off switch, and stops for devices set to less motion.
- Chats stay calm: nothing hangs or flashes there, and Pip is still after a crisis reply.

## Words

- Short and plain, in English and Bahasa Melayu.
- Every error says what happened and what to do next.
- Never call Mira a counsellor, therapy or treatment.
- Never call people students. Mira is for anyone 18 or older.
