<h1 align="center">Counting sheep 🐑</h1>

<p align="center"><i>A tiny hand-painted game for when you can't sleep, or just need a quiet minute. It follows your clock, so late at night the sheep leap under the stars.</i></p>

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

On a phone you'll feel it too: a soft tick for each white sheep you count, two tiny taps for a dark one, and a little flutter every tenth sheep.

<p align="center">
  <img src="docs/leap.gif" width="320" alt="A sheep gets a gentle nudge when you tap it mid-leap">
  <br><sub>Give a sheep a tap mid-leap and it gets a little nudge.</sub>
</p>

## Day and night

The game follows the sun where you are. Open it at lunch and it's a bright, breezy afternoon. Open it after dinner and you'll find the same hills under a deep blue sky, with stars coming out one by one, the moon in tonight's real phase and fireflies blinking over the grass.

<p align="center">
  <img src="docs/day-loop.gif" width="300" alt="The same scene drifting from a bright afternoon through a pink sunset into a starry night, then a lilac dawn and back to day">
  <br><sub>A whole day in the hills, sped up.</sub>
</p>

<table align="center">
  <tr>
    <td align="center"><img src="docs/scene-dawn.jpg" width="180" alt="Lilac dawn with the last stars fading"><br><sub>Dawn</sub></td>
    <td align="center"><img src="docs/scene-day.jpg" width="180" alt="Sunlit hills under a soft blue sky"><br><sub>Day</sub></td>
    <td align="center"><img src="docs/scene-sunset.jpg" width="180" alt="Peach and rose sunset glowing behind the hills"><br><sub>Sunset</sub></td>
    <td align="center"><img src="docs/scene-night.jpg" width="180" alt="Deep blue night with stars and a bright moon"><br><sub>Night</sub></td>
  </tr>
</table>

The in-between is the best part. Keep the game open through sunset and the sky drifts from gold to rose to violet to night, with no sudden jumps. Mornings are a little cooler and mistier than evenings, the way real ones are.

<p align="center">
  <img src="docs/day-and-night.jpg" width="760" alt="Two rows of small scenes: dusk going from golden light to pink, violet and a starry night, and dawn going from night through lilac and peach to morning">
  <br><sub>Top: dusk, about 7:00 to 8:10 pm. Bottom: dawn, about 6:20 to 7:50 am.</sub>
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
- The light follows the real sun: the game works out how high the sun is from your time zone (no location prompt), then blends hand-picked dusk, dawn and night colours smoothly so the sky never goes muddy in between.
- Want to peek at another hour? Add `?preview` to the link for a time slider, or `?time=19:30` to start at that time.
- Haptics use the phone's vibration on Android, and the system's light tick on iPhones with iOS 18 or later.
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
