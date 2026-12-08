# This fork

This is Luke's fork of [punxaphil/custom-sonos-card](https://github.com/punxaphil/custom-sonos-card). It's the Sonos Card that Home Assistant on lukesands-lenovo loads, in place of the copy from Marketplace.

Its `main` branch is the author's code plus our changes. Everything that only this fork needs lives in this `fork/` folder, so the author's files change only where we change the card itself. That keeps merging the author's updates simple.

## Changes from the author's card

All in the queue section:

- When a new song becomes the current one, only the queue's own list scrolls to it; the dashboard page stays put. The browser's `scrollIntoView`, which the author uses, also scrolls the page. See `src/utils/scroll-utils.ts`.
- The list sits in from the card's edges, so the album art lines up with the "Up next" title and the list stops the same distance above the card's bottom edge (`src/sections/queue/queue-list.ts`).
- Each song's album art fills the full height of its row, with more room between it and the title (the `largeThumbnail` option on `src/components/media-row.ts`). The row height itself comes from the card's `listItemHeight` setting, which Luke's "Up next" card sets to 2.6.
- With Music Assistant, clicking a song plays it now and keeps the rest of the queue. Right-clicking it, or pressing and holding it on a touchscreen, opens the menu of play options that a click used to open. Either way the song loses focus straight after, since the list reuses its rows when the queue reorders and the grey focus shading otherwise stayed behind on another song.

## Making a change

1. Work in a worktree with its own branch, cut from this fork's `main`.
2. Change the card under `src/`.
3. Run `fork/deploy` to type-check, test and build the card and load it into Home Assistant, then refresh the dashboard. `fork/deploy --dry-run` does the checks and build and says what loading it would change.
4. Open a pull request into this fork's `main`:

   ```sh
   gh pr create --repo lukeymclukeface/custom-sonos-card --base main
   ```

   Without `--repo`, `gh` offers to open the pull request on the author's repo.

`fork/deploy` builds in a throwaway Node container, so the laptop needs no Node of its own. It skips the author's lint: their own code fails its formatting rules, and their build reformats files to pass, which would change files we haven't touched.

## Taking the author's updates

The author tags each release, such as `v10.9.1`. Merge a release tag rather than their `main`, which can hold unreleased work. In a worktree branch cut from this fork's `main`:

```sh
git remote add upstream https://github.com/punxaphil/custom-sonos-card.git   # once per clone
git fetch upstream --tags
git merge v10.10.0
fork/deploy
```

Git stops at any file where the author and we changed the same lines; settle those, then commit the merge. Open a pull request into this fork's `main` as above.

## Things to leave alone

- Don't reinstall the Sonos Card from Marketplace. It would load a second copy beside this one, and `fork/deploy` stops with an error when it finds two.
- GitHub Actions stay off on this fork. The author's workflows publish releases to their own repos and update another of their repos, which would fail here.
