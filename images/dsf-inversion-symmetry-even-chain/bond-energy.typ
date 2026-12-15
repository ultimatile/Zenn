// Bond energies <S_x . S_{x+1}> of the n = 12 open Heisenberg chain ground state
// (two-site DMRG, chi = 128). The reference site c = 6 and the mirror center
// x = 5.5 are marked.
#import "@preview/cetz:0.4.2"

#set page(width: auto, height: auto, margin: 8pt)

#let jp(content) = text(font: "BIZ UDPGothic")[#content]

#let labels = (
  "-0.6563", "-0.2907", "-0.5736", "-0.3281", "-0.5540", "-0.3365",
  "-0.5540", "-0.3281", "-0.5736", "-0.2907", "-0.6563",
)
#let energies = labels.map(float)

#let strong = rgb("#3b6fb6")
#let weak = rgb("#9dbbe3")
#let ref-fill = orange.lighten(55%)

#cetz.canvas(length: 1cm, {
  import cetz.draw: *

  let dx = 0.9 // distance between sites
  let ys = 5.0 // plot height per unit of energy
  let bw = 0.55 // bar width
  let n = 12
  let pos(i) = i * dx
  let y0 = 0.0 // energy 0
  let yv(e) = y0 + e * ys

  // y axis with ticks
  line((-0.6, yv(0)), (-0.6, yv(-0.7)), stroke: 0.7pt)
  for e in (0.0, -0.2, -0.4, -0.6) {
    line((-0.68, yv(e)), (-0.6, yv(e)), stroke: 0.7pt)
    content((-0.75, yv(e)), anchor: "east", text(0.75em)[$#calc.round(e, digits: 1)$])
    if e != 0.0 {
      line((-0.6, yv(e)), (pos(n - 1) + 0.4, yv(e)), stroke: (paint: luma(85%), thickness: 0.4pt))
    }
  }
  content((-1.75, yv(-0.35)), angle: 90deg, text(0.85em)[$chevron.l bold(S)_x dot bold(S)_(x+1) chevron.r$])

  // zero line
  line((-0.6, yv(0)), (pos(n - 1) + 0.4, yv(0)), stroke: 0.7pt)

  // bars, centered on the bond between sites i and i+1
  for (i, e) in energies.enumerate() {
    let xm = (pos(i) + pos(i + 1)) / 2
    let fill = if calc.even(i) { strong } else { weak }
    rect((xm - bw / 2, yv(0)), (xm + bw / 2, yv(e)), fill: fill, stroke: 0.5pt + luma(30%))
    content((xm, yv(e) - 0.25), text(0.6em)[$#labels.at(i).replace("-", "−")$])
  }

  // chain of sites below the bars
  let yc = yv(-0.7) - 0.75
  for i in range(n - 1) {
    line((pos(i) + 0.17, yc), (pos(i + 1) - 0.17, yc), stroke: 1pt)
  }
  for i in range(n) {
    circle((pos(i), yc), radius: 0.17, fill: if i == 6 { ref-fill } else { white }, stroke: 0.8pt)
    content((pos(i), yc - 0.4), text(0.7em)[$#i$])
  }
  content((pos(6), yc + 0.42), text(0.75em)[$c$])

  // mirror center
  let xm = (pos(5) + pos(6)) / 2
  let mirror = (paint: blue, thickness: 0.9pt, dash: "dashed")
  line((xm, yv(0) + 0.25), (xm, yv(energies.at(5)) - 0.08), stroke: mirror)
  line((xm, yv(energies.at(5)) - 0.42), (xm, yc - 0.25), stroke: mirror)

  // legend
  let yl = yc - 1.05
  rect((0.0, yl - 0.12), (0.3, yl + 0.12), fill: strong, stroke: 0.5pt + luma(30%))
  content((0.4, yl), anchor: "west", text(0.75em, jp[強いボンド]))
  rect((2.4, yl - 0.12), (2.7, yl + 0.12), fill: weak, stroke: 0.5pt + luma(30%))
  content((2.8, yl), anchor: "west", text(0.75em, jp[弱いボンド]))
  line((4.8, yl), (5.2, yl), stroke: (paint: blue, thickness: 0.9pt, dash: "dashed"))
  content((5.3, yl), anchor: "west", text(0.75em, fill: blue, jp[鏡映中心]))
  circle((7.25, yl), radius: 0.12, fill: ref-fill, stroke: 0.8pt)
  content((7.45, yl), anchor: "west", text(0.75em)[#jp[参照サイト] $c = 6$])
})
