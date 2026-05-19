# FlipGravity - Project Summary

## Overview
FlipGravity is a side-scrolling endless runner game ported to Meta Horizon Studio. Players tap to flip gravity, jump, and use emergency abilities to avoid obstacles and collect coins.

## Game Mechanics
- **Gravity Flip**: Tap to reverse gravity direction (with mid-air double flip)
- **Jump**: Standard jump when grounded (Runner character only)
- **Shoot**: Fire bullets that destroy enemies on hit (Shooter character only)
- **Emergency Delete**: Clears all obstacles with a lightning effect (cooldown-based)
- **Lives System**: Players have 3 lives with temporary invulnerability after taking damage
- **Difficulty Scaling**: Speed increases over time with level thresholds
- **Scoring**: Distance-based scoring plus coin collection bonuses, plus bonus for shooting enemies

## Character Types
- **Runner** (default): Has gravity flip, jump, and emergency delete abilities
- **Shooter**: Has gravity flip and emergency delete, but replaces jump with a bullet-shooting ability. Bullets travel rightward and destroy spike/moving enemies on contact for bonus points.
- **Selection**: Players choose their character type on the title screen by tapping a toggle button before starting the game.

## Persistence
- **High Score**: Persisted across sessions using PlayerVariablesService (`pvar_fg_highscore`)
- **Tutorial Completion**: Persisted so the tutorial only shows on the player's first session (`pvar_fg_tutorial_done`)
- **Mechanism**: Server loads player variables on join, broadcasts to client via NetworkEvent. Client sends save requests via NetworkEvent when high score updates or tutorial completes.

## UI
- Custom UI (XAML-based) with slot-based rendering for obstacles, coins, particles, and popups
- Portrait layout (390×844 canvas)
- Screens: Title, Playing (HUD + controls), Game Over
- **God Mode**: Hidden debug mode activated by tapping top-right corner 5 times. Shows "GOD MODE" indicator and a "RESET DATA" button that clears high score and tutorial persistence. Deactivated when returning to title.

## Audio
- Background music for title, playing, and result screens
- Sound effects for actions (flip, jump, coin, death, lightning, speed-up)
