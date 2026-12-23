<h1 align="center">Counting sheep 🐑</h1>

<p align="center"><i>A tiny hand-painted game for when you can't sleep, or just need a quiet minute.</i></p>

<p align="center">
  <a href="https://choongching.github.io/counting-sheep/"><img src="docs/hero.jpg" width="420" alt="Fluffy sheep leaping across a misty gorge between two flowery cliffs"></a>
</p>

<p align="center"><b><a href="https://choongching.github.io/counting-sheep/">▶ Play it in your browser</a></b><br>No download, no sign up. Works on your phone too.</p>

---

## How to play

- Sheep trot up to the edge of a misty gorge and leap across, one after another.
- Tap a **white** sheep while it's in the air to count it.
- The dark sheep are just along for the ride. Tapping them won't add to your count.

That's it. There are no levels, no timer and no score to beat. The sheep keep coming for as long as you want to keep counting.

<p align="center">
  <img src="docs/leap.gif" width="320" alt="A sheep gets a gentle nudge when you tap it mid-leap">
  <br><sub>Give a sheep a tap mid-leap and it gets a little nudge.</sub>
</p>

## Meet the flock

Every sheep is painted from thousands of tiny brush strokes, so each one looks a bit fluffy and unfinished, like a sketch that came to life.

<table align="center">
  <tr>
    <td align="center"><img src="docs/sheep-white.jpg" width="230" alt="A white sheep with a black face, standing in the grass"><br><sub>The one you're counting</sub></td>
    <td align="center"><img src="docs/sheep-dark.jpg" width="230" alt="A dark woolly sheep among yellow flowers"><br><sub>The one you're not</sub></td>
    <td align="center"><img src="docs/sheep-leap.jpg" width="230" alt="A white sheep mid-leap with its legs tucked in"><br><sub>Mid-leap, legs tucked in</sub></td>
  </tr>
</table>

## How it's made

- Painted in the browser with [three.js](https://threejs.org/). The sheep, cliffs, bushes and flowers are all made of small brush dabs, not flat pictures.
- A soft film finish on top: a gentle glow, paper grain and a warm light leak.
- The clouds drift slowly and the sheep trot, crouch and land with a little bounce.
- The whole game is a single file, `index.html`, so it runs anywhere.

## Build it yourself

The source is in `source/`.

```
cd source
npm install
npm run build
```

This makes the game as one file at `source/dist/counting-sheep.html`. Copy it to `index.html` at the top of the repo to update the site.

---

<p align="center"><sub>Made with care by <a href="https://github.com/choongching">@choongching</a>. Sweet dreams. 🌙</sub></p>
