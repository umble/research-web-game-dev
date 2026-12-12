# Kinematic movement, no physics engine

Runner motion is hand-written: position is distance along the Track plus a sideways offset and a height, with scripted jump/slide curves and simple box collision checks. We chose this over a physics library such as Rapier or cannon-es because runner games need tight, predictable, frame-exact control. Physics-driven movement feels floaty, and its results are hard to reproduce in tests. Stack: Vite, TypeScript, three.js, Vitest.
