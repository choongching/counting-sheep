# Counting sheep

A tiny hand-painted counting sheep game. Fluffy sheep leap a misty gorge between two sunlit cliffs. Tap the white ones in mid-air to count them; the dark ones don't count.

Play it: https://choongching.github.io/counting-sheep/

## How it's made

- Built with three.js and custom brush splats: every sheep, cliff and bush is thousands of small painted strokes.
- A soft film finish on top: glow, grain and a warm light leak.
- The whole game is one file, `index.html`, so it runs anywhere.

## Source

The source is in `source/`. To build it:

```
cd source
npm install
npm run build
```

This writes a single-file game to `source/dist/counting-sheep.html`. Copy it to `index.html` at the root to update the site.
