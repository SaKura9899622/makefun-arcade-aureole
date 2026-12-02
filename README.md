# Aureole

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade game for make.fun's “Make the best arcade game” bounty. You are a warden on a golden halo around a sleeping sun. Shards drift inward. Pulse to knock them out before they strike the core. Catch teal motes. A close hush — knocking a shard almost at the sun — pays more.

## Play

Needs Node.js 22.18 or later.

```sh
node serve.ts
```

Open http://127.0.0.1:8080 in a desktop browser.

- Move around the halo with the mouse, or A / D / arrow keys
- Click or Space to pulse
- R restarts after a game over (or mid-run)
- M mutes

A shard that touches the core costs a wick. You have three wicks. The HUD shows the score at the top, wicks in the top-left corner, and the wave number in the top-right. Game over shows the final score.

Deterministic screenshot scenes (used to capture `screenshots/`):

```
http://127.0.0.1:8080/?shot=title&seed=aureole
http://127.0.0.1:8080/?shot=play&seed=aureole
http://127.0.0.1:8080/?shot=late&seed=aureole
http://127.0.0.1:8080/?shot=end&seed=aureole
```

## Hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`vendor/makefun-game.ts` is the official kit copy, unchanged.

## License

MIT
