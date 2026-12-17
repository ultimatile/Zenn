// Mirror center x = (n-1)/2 of an open chain: on a bond for even n, on a site for odd n.
// The reference site c = floor(n/2) is highlighted.
#import "@preview/cetz:0.4.2"

#set page(width: auto, height: auto, margin: 8pt)

#let jp(content) = text(font: "BIZ UDPGothic")[#content]

#let ref-fill = orange.lighten(55%)

#cetz.canvas(length: 1cm, {
  import cetz.draw: *

  let r = 0.26
  let dx = 1.0

  // one chain of n sites, drawn at height y, centered so that the mirror
  // centers of both chains line up at x = 0
  let chain(n, y, title, label-mirror: false) = {
    let c = calc.floor(n / 2)
    let x0 = -(n - 1) / 2 * dx
    let pos(i) = x0 + i * dx
    for i in range(n - 1) {
      line((pos(i) + r, y), (pos(i + 1) - r, y), stroke: 1.1pt)
    }
    for i in range(n) {
      circle(
        (pos(i), y),
        radius: r,
        fill: if i == c { ref-fill } else { white },
        stroke: 1pt,
      )
      content((pos(i), y - 0.55), text(0.8em, $#i$))
    }
    // reference site label
    content((pos(c), y + 0.75), text(0.85em)[$c = #c$])
    // mirror center
    let top = if label-mirror { y + 1.0 } else { y + 0.42 }
    line((0, y - 0.42), (0, top), stroke: (paint: blue, thickness: 0.9pt, dash: "dashed"))
    if label-mirror {
      content((-0.12, top), anchor: "east", text(0.8em, fill: blue)[#jp[鏡映中心] $x = (n-1)\/2$])
    }
    content((x0 - 1.5, y), title)
  }

  chain(6, 0, [$n = 6$], label-mirror: true)
  chain(7, -2.4, [$n = 7$])

})
