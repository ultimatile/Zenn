// Periodic chain of n = 6 sites: the mirror axis through any site c passes
// through the opposite site, so every site is a mirror center even for even n.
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
  // site i at angle measured so that c sits on the right and c + n/2 on the left
  let ang(i) = (i - c) * 360deg / n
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

  // mirror axis through c and the opposite site
  line((-R - 0.6, 0), (R + 0.6, 0), stroke: (paint: blue, thickness: 0.9pt, dash: "dashed"))

  // sites
  for i in range(n) {
    let (x, y) = p(i)
    circle((x, y), radius: r, fill: if i == c { ref-fill } else { white }, stroke: 1pt)
    if calc.abs(y) < 1e-9 {
      // sites on the mirror axis: label above, off the dashed line
      content((x, y + 0.5), text(0.8em)[$#i$])
    } else {
      let s = 1.0 + 0.55 / R
      content((x * s, y * s), text(0.8em)[$#i$])
    }
  }
  content((p(c).at(0) + 0.55, -0.38), text(0.8em)[$c$])

  // legend
  content((0, -R - 0.95), text(0.8em)[#text(fill: blue)[#jp[破線：鏡映軸]] #h(1.2em) #jp[色付き：参照サイト] $c = 3$])
})
