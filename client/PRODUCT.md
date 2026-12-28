# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

One person, running it locally, who plays UCI chess engines against each other. It may open to the public later, so the sign-in page should make sense to a stranger.

## Product Purpose

A signed-in user uploads chess engines (Windows `.exe` or Linux programs), plays two of them against each other, watches the game live and replays it later.

## Positioning

It runs the visitor's own engine files, not a fixed list of bots. A referee ends the game when an engine crashes, runs out of time or plays an illegal move, and that engine loses.

## Operating Context

- Pages: sign in, create account, matches (home), engines, one match.
- Home: starting a match is at the top, the list of previous matches is in the lower half.
- Matches run one at a time, so a match can wait in a queue.
- A game can be up to 300 moves by each side.

## Capabilities and Constraints

- Thinking time per move: 0.1, 0.5, 1 or 5 seconds.
- Engine files up to 150 MB. An engine may play itself.
- Match states: queued, running, finished, cancelled, failed.
- A match shows what each bot reports about its own thinking: depth, time, positions, score and expected line. The 3 deepest rows are saved with each move.
- There are no ratings, clocks, openings or statistics about players, and no evaluations other than the bots' own. Do not show any.
- Redesign scope: look and layout may change, features stay the same.
- Every component has its own folder; `src/structure.test.ts` enforces it.

## Brand Commitments

- Name: BotGambit.
- Evergreen color scheme: a dark green and a lighter green. White is mostly for text and small things such as buttons, never a large area.
- It should feel like a real chess engine site. chess.com is the inspiration for the basic layout, not something to copy.
- Clean and slick, never cluttered, but not basic.

## Evidence on Hand

No testimonials, usage numbers or press. Do not invent any.
