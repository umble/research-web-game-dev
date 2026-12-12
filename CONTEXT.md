# Runner Game

A 3D browser game where the Runner automatically runs along a curving Track and dodges Obstacles to reach the end of each Level.

## Language

### World

**Track**:
The curved path a Level follows, with a width the Runner can move across freely.
_Avoid_: Road, path, spline, lane

**Level**:
A Track of fixed length that ends at a Finish Line. Clearing it unlocks the next Level, and each Level is harder than the one before.
_Avoid_: Stage, world

**Finish Line**:
The point at the end of a Level's Track; reaching it clears the Level.
_Avoid_: Goal, end

**Obstacle**:
Something on the Track that hurts the Runner on contact.
_Avoid_: Hazard, trap

**Obstacle Pattern**:
A hand-designed group of Obstacles, always possible to get through, placed along a Track as a unit. Levels are built by placing Obstacle Patterns chosen for that Level's difficulty.
_Avoid_: Chunk, segment, section

### Runner

**Runner**:
The character the player controls. It always moves forward along the Track; the player steers it sideways and triggers Moves.
_Avoid_: Player (that's the human), character, avatar

**Move**:
An action the Runner can perform on command, such as jump or slide. Some Moves unlock in later Levels.
_Avoid_: Action, trick, ability
