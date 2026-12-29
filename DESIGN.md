# Mira design rules

Agreed in December 2026. Read this before designing or changing any page.

Working example of every rule: https://claude.ai/artifact/PMYoUcEijNCQLM2eyHxMjX

## Layout

- **No plain column forms.** Never stack bare labels and outlined boxes in one narrow column on an empty page.
  - Sign-in, sign-up and reset: a scene on one side, the form on the other.
    The scene must tell what the page is for and answer the form: a cottage lights up and opens, a tree grows, a letter is sent. Never leave an empty backdrop: the sky and the hills go from edge to edge, and the form lies on a sheet over them. Consent boxes don't trigger anything, so nobody is nudged to agree.
  - Feedback and first messages: one writing box on the hills, with things to tap.
  - Profile and My account: a header with the person's picture, then grouped panels side by side.
  - Settings: groups with a title and one line of help, then rows with the control on the right.
- Use sliding switches, plus and minus buttons, and tappable choices before typing.
- A save bar appears only when something has changed.
- Use the width on a computer. On a phone, everything becomes one column with a menu at the bottom.
- On a very large window, or one zoomed far out, words, buttons and pages grow with `--grow` in `tokens.css`. Multiply a new width or height by it.
- Codes from a phone get six places to type in, never one plain box.
- Every page must work from 50% to 400% browser zoom. In a window with little height, the menu moves up under the logo and Pip leaves the chat, so the words keep their room.

## Look

- Keep the blue, the mint and Figtree. Colours and sizes come from `src/shared/theme/tokens.css`, never typed into a page. The style check refuses them anywhere else.
- Night must feel as soothing as day: indigo to plum with warm lamp light. No heavy green blocks, no charcoal.
- The logo reads as a brain first and a tree second.
- Admin pages: a console with live charts, never bare numbers. Pale by day, glowing by night.

## Header

- The day and night button is at the top of every page, beside the festive button. Do not repeat it in a footer.
- The person's picture opens two choices, Profile and Sign out. Everything else about the person is on the profile page, which keeps its own Sign out button.
- Check the header at 320, 360 and 500 px in Bahasa Melayu. Every button stays whole.

## Motion

- Going from page to page melts one into the next, and the mark in the menu glides along. Give every `Link` that opens a page `viewTransition`. Links between chats go without it.
- Whatever takes time says so: `isBusy` on the button that was pressed, grey rows where a list will be (`Loaded`), and Mira's logo breathing while the whole page is on its way (`Opening`).
- Nothing pops in. Things arrive, leave and change gradually.
- Day and night change slowly on every page, admin included, while everything else keeps moving.
- A page never shows two suns or moons. Where one is drawn, that same one sets and the other rises in its place. Where none is drawn, as in admin, none appears during the change either.
- Pip takes things out, uses them and puts them away. Pip is small, looks at whoever is near, can be picked up, and falls back by its own weight.
- What Pip says appears word by word and stays as long as it takes to read. Pip never speaks first in a chat.
- Anything people can touch moves the way their hand moves, stays with it, then settles by its own weight.
- Every effect has an off switch, and stops for devices set to less motion.
- Chats stay calm: nothing hangs or flashes there, and Pip is still after a crisis reply.

## Words

- Short and plain, in English and Bahasa Melayu.
- Every error says what happened and what to do next.
- Never call Mira a counsellor, therapy or treatment.
- Never call people students. Mira is for anyone 18 or older.
