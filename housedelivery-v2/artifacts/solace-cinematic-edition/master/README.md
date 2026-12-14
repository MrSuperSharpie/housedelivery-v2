# Solace typography master preview

Run `node serve.mjs` from `prototypes/solace-phase5` and open [the local preview](http://127.0.0.1:4183/experiences/solace). Playback starts muted. The speaker joins the soundtrack at the current picture time.

The opening logo precedes 23 seconds of type. Each title uses the same sine easing on the film clock. The last column gives the interval with no type before the next cue.

| Title | Start | Fade in | Hold | Fade out | Clear |
| --- | ---: | ---: | ---: | ---: | ---: |
| You see a beautiful home. | 2.69 | 1.15 | 1.45 | 1.05 | 0.25 |
| We see the future of homebuilding. | 6.59 | 1.15 | 1.45 | 1.05 | 0.25 |
| Precision-engineered. | 10.49 | 0.85 | 1.00 | 0.85 | 0.20 |
| Factory-manufactured. | 13.39 | 0.85 | 1.00 | 0.85 | 0.20 |
| Intelligently coordinated. | 16.29 | 0.85 | 1.00 | 0.85 | 0.20 |
| Thousands of components. | 19.19 | 0.95 | 1.15 | 0.95 | 0.20 |
| One integrated system. | 22.44 | 0.95 | 1.15 | 0.95 | 0.20 |

All times are in seconds. The first roof movement starts at 24.29 and the opening ends at 25.69. The assembly and closing retain their prior pace. The presentation settles at 90.27.

This folder contains the synchronized preview mix of *Still Light*, rendered locally from `score.cpp`. The first six bars follow the revised introduction. From the roof lift onward, musical cues shift by 6.19 seconds relative to the previous launch mix.
