// Periodic chain of N = 6 sites (numbered from 1): the mirror axis through any site c passes
// through the opposite site, so every site is a mirror center even for even N.
#import "@preview/cetz:0.4.2"

#set page(width: auto, height: auto, margin: 8pt)

#let jp(content) = text(font: "BIZ UDPGothic")[#content]

#let ref-fill = orange.lighten(55%)

#cetz.canvas(length: 1cm, {
  import cetz.draw: *

  let n = 6
  let c = 3
  let R = 1.6
  let r = 0.26
  // c at the top, the opposite site c + n/2 at the bottom; sites run clockwise
  let ang(i) = 90deg - (i - c) * 360deg / n
  let p(i) = (R * calc.cos(ang(i)), R * calc.sin(ang(i)))

  // bonds, the periodic bond (n-1, 0) included
  for i in range(n) {
    let j = calc.rem(i + 1, n)
    let (ax, ay) = p(i)
    let (bx, by) = p(j)
    let (lx, ly) = (bx - ax, by - ay)
    let l = calc.sqrt(lx * lx + ly * ly)
    let (ux, uy) = (lx / l, ly / l)
    line((ax + r * ux, ay + r * uy), (bx - r * ux, by - r * uy), stroke: 1.1pt)
  }

  // vertical mirror axis through c and the opposite site
  let mirror = (paint: blue, thickness: 0.9pt, dash: "dashed")
  line((0, -R - 0.6), (0, R + 0.6), stroke: mirror)
  content((0.12, -R - 0.6), anchor: "west", text(0.8em, fill: blue, jp[鏡映軸]))

  // sites; those on the axis are labeled beside it, the others outside the ring
  for i in range(n) {
    let (x, y) = p(i)
    circle((x, y), radius: r, fill: if i == c { ref-fill } else { white }, stroke: 1pt)
    if calc.abs(x) < 1e-9 {
      let lab = if i == c { $c = #(i + 1)$ } else { $#(i + 1)$ }
      content((x + 0.4, y), anchor: "west", text(0.8em, lab))
    } else {
      let s = 1.0 + 0.55 / R
      content((x * s, y * s), text(0.8em)[$#(i + 1)$])
    }
  }
})
