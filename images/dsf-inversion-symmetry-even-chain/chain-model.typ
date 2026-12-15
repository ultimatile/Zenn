// Open spin-1/2 Heisenberg chain H = J sum_x S_x . S_{x+1} on sites x = 0, ..., n-1.
#import "@preview/cetz:0.4.2"

#set page(width: auto, height: auto, margin: 8pt)

#let jp(content) = text(font: "BIZ UDPGothic")[#content]

#cetz.canvas(length: 1cm, {
  import cetz.draw: *

  let r = 0.28
  // x positions of the drawn sites and their labels; `none` marks the gap.
  let sites = (
    (0.0, $0$),
    (1.2, $1$),
    (2.4, $2$),
    (none, none),
    (4.8, $n-2$),
    (6.0, $n-1$),
  )

  // bonds
  for (a, b) in ((0.0, 1.2), (1.2, 2.4), (4.8, 6.0)) {
    line((a + r, 0), (b - r, 0), stroke: 1.2pt)
  }
  line((2.4 + r, 0), (3.15, 0), stroke: 1.2pt)
  line((4.05, 0), (4.8 - r, 0), stroke: 1.2pt)
  content((3.6, 0), $dots.c$)

  // coupling label on the first bond
  content((0.6, 0.38), $J$)
  content((1.8, 0.38), $J$)
  content((5.4, 0.38), $J$)

  // sites
  for (x, lab) in sites {
    if x != none {
      circle((x, 0), radius: r, fill: white, stroke: 1pt)
      content((x, -0.62), text(0.85em, lab))
    }
  }

  // open ends
  content((-0.5, 0), anchor: "east", text(0.85em, jp[開放端]))
  content((6.5, 0), anchor: "west", text(0.85em, jp[開放端]))

  // Hamiltonian
  content((3.0, -1.65), $H = J display(sum_(x=0)^(n-2)) bold(S)_x dot bold(S)_(x+1)$)
})
