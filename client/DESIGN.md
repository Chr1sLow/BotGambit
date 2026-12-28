---
name: BotGambit
description: Two chess engines, one board, in two greens.
colors:
  menu: "#04150e"
  page: "#072117"
  inset: "#082619"
  panel: "#0d3323"
  raised: "#154530"
  hover: "#1e593f"
  text: "#ffffff"
  text-soft: "#9dc1af"
  accent: "#8fd0a8"
  on-accent: "#0b241a"
  action: "#ffffff"
  on-action: "#0e2f22"
  danger: "#b03a26"
  square-light: "#bddcc5"
  square-dark: "#3e7d5c"
typography:
  tagline:
    fontFamily: "Onest Variable, Helvetica Neue, Arial, sans-serif"
    fontSize: "2rem"
    fontWeight: 800
    lineHeight: 1.18
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Onest Variable, Helvetica Neue, Arial, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Onest Variable, Helvetica Neue, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Onest Variable, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 500
rounded:
  small: "6px"
  base: "8px"
  control: "10px"
  panel: "12px"
components:
  button-primary:
    backgroundColor: "{colors.action}"
    textColor: "{colors.on-action}"
    rounded: "{rounded.control}"
    height: "52px"
  button-secondary:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.text}"
    rounded: "{rounded.base}"
    height: "44px"
  panel:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.panel}"
    padding: "20px"
  choice-selected:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.control}"
---

# BotGambit design

The values live in `src/styles/tokens.scss`. When this file and the code disagree, the code is right.

## Overview

A place to run chess engines, laid out the way chess players expect: menu on the left, a large board, a panel beside it, a list of games below. The board is the brightest thing on every screen. Everything else is dark green and stays quiet.

## Colors

- **Dark greens** are surfaces. The closer something is, the lighter it gets: menu, page, inset, panel, raised.
- **Lighter green** (`accent`) means chosen, current or won. Do not use it as decoration.
- **White** is text, plus the one main button on a screen. It is never a large area.
- **Red** is only for deleting, errors and a checkmated king.

## Typography

One family, Onest. Weight and size carry the hierarchy: 700 for titles and names, 600 for controls, 400 for text. Soft green text is for details. Nothing goes below 13px, except the coordinates on the board.

## Layout

- The menu is 200px wide at the side. Below 760px it becomes a bar at the bottom of the screen.
- Two columns from 1080px, with 20px between panels. One column below that.
- The match board is as large as fits with both names on screen. The panel beside it is exactly as tall, and between 400px and 560px wide: it takes the width the board cannot use. The match page is wider than the others for this.

## Elevation & Depth

Flat. Depth comes from lighter greens, not shadows or borders. Only the dialog has a shadow.

## Shapes

Corners are rounded, and smaller the further in: 12px panels, 10px controls, 8px buttons and fields, 6px for small marks and the board.

## Components

- **EngineIcon:** a chess piece on a shade of green, both decided by the engine's name, so an engine can be recognised everywhere. In a match the piece has the colour of the side it plays.
- **SideMark:** the white or black square that says which side someone plays.
- **Panel:** every titled block of a page.
- **Button:** `primary`, `secondary`, `quiet`, `danger`.
- **ConfirmDialog:** before anything that cannot be undone.
- **Thinking panel:** below the playback buttons, White's half above Black's. Each has the bot's name, what its rows are about ("Thinking" or a move) and one row per depth, deepest first. Its height never depends on the number of rows, and rows appear without animation. Scores are from that bot's own side.

Motion lasts under 300ms and only moves or fades. The exception is starting a match, when the board grows from the home page into the game over 360ms. Arrow keys never animate, and people who ask for reduced motion get fades only.

## Do's and Don'ts

- Do keep one white button per screen.
- Do say with words what a color says: "Won", "Playing now".
- Don't show ratings, clocks, openings or statistics about players. The only evaluations are the ones a bot reports itself, in the thinking panel.
- Don't add borders or stripes to separate things that space already separates.
