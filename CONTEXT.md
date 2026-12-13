# Runner Game

A 3D browser game where the Runner automatically runs along a curving Track and dodges Obstacles to reach the end of each Level.

## Language

### World

**Track**:
The curved, hilly path a Level follows, with a width the Runner can move across freely.
_Avoid_: Road, path, spline, lane

**Edge**:
A side of the Track. Some Edges have a Side Wall that keeps the Runner on the Track; open ones let the Runner Fall off.
_Avoid_: Border, rail

**Side Wall**:
A wall along an Edge that stops the Runner leaving the Track sideways.
_Avoid_: Barrier (that's an Obstacle kind), rail

**Level**:
A Track of fixed length that ends at a Finish Line. Clearing it unlocks the next Level, and each Level is harder than the one before.
_Avoid_: Stage, world

**Finish Line**:
The point at the end of a Level's Track; reaching it clears the Level.
_Avoid_: Goal, end

**Obstacle**:
Something on the Track that costs the Runner Health. There are four kinds: Barrier, Overhead, Block and Gap.
_Avoid_: Hazard, trap

**Barrier**:
A low, full-width Obstacle the Runner must jump over.

**Overhead**:
A high, full-width Obstacle the Runner must slide under.

**Block**:
A partial-width Obstacle the Runner must steer around.

**Gap**:
A hole in the Track the Runner must jump across; failing to clear it is a Fall.
_Avoid_: Pit, hole

**Obstacle Pattern**:
A hand-designed group of Obstacles, always possible to get through, placed along a Track as a unit. Coins and Power-ups are placed inside Obstacle Patterns too. Levels are built by placing Obstacle Patterns chosen for that Level's difficulty.
_Avoid_: Chunk, segment, section

### Runner

**Runner**:
The character the player controls. It always moves forward along the Track; the player steers it sideways and triggers Moves.
_Avoid_: Player (that's the human), character, avatar

**Move**:
An action the Runner can perform on command, such as jump or slide. Some Moves unlock in later Levels.
_Avoid_: Action, trick, ability

### Runs and damage

**Run**:
One attempt at a Level, from its start until the Runner reaches the Finish Line or runs out of Health. A failed Run always restarts from the beginning of the Level.
_Avoid_: Attempt, try, life

**Health**:
How much damage the Runner can take in a Run; it starts at 3. Reaching 0 fails the Run.
_Avoid_: Lives, HP, hearts

**Hit**:
The Runner touching a Barrier, Overhead or Block. Costs 1 Health and is followed by a short time of invulnerability.
_Avoid_: Crash, collision

**Fall**:
The Runner leaving the Track, through a Gap or over an open Edge. Costs 1 Health and leads to a Respawn.
_Avoid_: Death

**Respawn**:
Putting the Runner back on the Track after a Fall, at a point far enough behind where it left the Track to give the player time to react.
_Avoid_: Reset, checkpoint

### Rewards

**Coin**:
A pickup placed along the Track that adds to the Run's score.
_Avoid_: Gem, token

**Star**:
A per-Level reward, up to three: one for reaching the Finish Line, one for collecting at least 80% of the Coins (a Level with no Coins always gives it), and one for losing no Health. A Hit absorbed by a Shield does not count as losing Health.
_Avoid_: Medal, rating

**Power-up**:
A pickup on the Track that gives the Runner a temporary or one-off benefit, such as more speed.
_Avoid_: Boost (unless that is the Power-up's name), item, bonus

**Shield**:
A Power-up that absorbs the next Hit. It does not protect against a Fall.

**Heal**:
A Power-up that restores 1 Health, up to the maximum.

**Magnet**:
A Power-up that pulls nearby Coins to the Runner for a short time.

**Boost**:
A Power-up that makes the Runner faster for a short time and lets it smash through Barriers, Overheads and Blocks. It does not protect against a Fall.
_Avoid_: Speed-up, dash
