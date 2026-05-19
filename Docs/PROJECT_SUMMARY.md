# FlipGravity - Project Summary

## Overview
FlipGravity is a side-scrolling endless runner game ported to Meta Horizon Studio. Players tap to flip gravity, jump, and use emergency abilities to avoid obstacles and collect coins.

## Game Mechanics
- **Gravity Flip**: Tap to reverse gravity direction (with mid-air double flip)
- **Jump**: Standard jump when grounded
- **Emergency Delete**: Clears all obstacles with a lightning effect (cooldown-based)
- **Lives System**: Players have 3 lives with temporary invulnerability after taking damage
- **Difficulty Scaling**: Speed increases over time with level thresholds
- **Scoring**: Distance-based scoring plus coin collection bonuses
- **Character Selection**: Players choose between Normal and Shield characters on the title screen

## Character Types
- **Normal**: Has Emergency Delete ability, 3 lives, 1.5s invulnerability after taking damage
- **Shield**: No Emergency Delete ability. Automatically gains 1 shield every 5 seconds (max 5). Shields absorb hits without losing lives. 1 second invulnerability after shield consumption.

## Persistence
- **High Score**: Persisted across sessions using PlayerVariablesService (`pvar_fg_highscore`)
- **Tutorial Completion**: Persisted so the tutorial only shows on the player's first session (`pvar_fg_tutorial_done`)
- **Mechanism**: Server loads player variables on join, broadcasts to client via NetworkEvent. Client sends save requests via NetworkEvent when high score updates or tutorial completes.

## UI
- Custom UI (XAML-based) with slot-based rendering for obstacles, coins, particles, and popups
- Portrait layout (390×844 canvas)
- Screens: Title (with character selection), Playing (HUD + controls), Game Over
- **God Mode**: Hidden debug mode activated by tapping top-right corner 5 times. Shows "GOD MODE" indicator and a "RESET DATA" button that clears high score and tutorial persistence. Deactivated when returning to title.

## Audio
- Background music for title, playing, and result screens
- Sound effects for actions (flip, jump, coin, death, lightning, speed-up)
