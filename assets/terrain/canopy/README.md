# Lantern Reach · Pixel Workshop

See the [art direction](../../../docs/terrain-art.md#art-direction) for the
two playable references and the principles behind them.

## Sunwashed Song

![Sunwashed Song morning meadow](sunwashed-song.png)

The [morning painting](sunwashed-song.pixel.json) keeps the sky, ridges,
hillside, three trees, grass flecks and flowers on eight editable layers.
It follows the view from the ordinary Varied Terrain seed `sunwashed-song`.
Export the composite at its native 336×168 size as `sunwashed-song.png`.

## Lantern Reach

The three portraits form a single view from the overlook. The home screen
uses the dusk painting. In the world, the terrain, trees and lights are live.

![Daylight view of Honey Oak, Rain Willow and Lantern Ash](day.png)

![The same islands at dusk](dusk.png)

| Tree | Day portrait | Dusk portrait | Cutout study | Connected sheet |
| --- | --- | --- | --- | --- |
| Honey Oak | [Day](honey.pixel.json) | [Dusk](honey-dusk.pixel.json) | [Sprays](honey-sprays.pixel.json) | [Honey Oak](../sunwashed/honeyOak.pixel.json) |
| Rain Willow | [Day](veil.pixel.json) | [Dusk](veil-dusk.pixel.json) | [Sprays](veil-sprays.pixel.json) | [Rain Willow](../sunwashed/rainWillow.pixel.json) |
| Lantern Ash | [Day](lantern.pixel.json) | [Dusk](lantern-dusk.pixel.json) | [Sprays](lantern-sprays.pixel.json) | [Lantern Ash](../sunwashed/lanternAsh.pixel.json) |

Open any `.pixel.json` directly in Pixel Workshop. Each 176×216 portrait
separates the valley, island, crown, branches, clusters, fringe and visitor.
The 128×128 studies separate the shaded leaves and sunlit sprays from the
fruit and dew. The terrain recipe samples only the first two layers. That
keeps the hanging fruit free to swing and light up in three dimensions.

## Moving foliage

![Foliage, hanging fronds, ivy, grasses and wildflowers](sprigs.png)

The [sprig sheet](sprigs.pixel.json) contains 40 drawings of 32×64 pixels.
Each half-row holds four variations. Read left to right, top to bottom.

| Row | First four | Last four | Attachment |
| --- | --- | --- | --- |
| 1 | Oak sprays | Ash sprays | Bottom |
| 2 | Willow curtains | Trailing ivy | Top |
| 3 | Grass | Wildflowers | Bottom |
| 4 | Green leaf sprays | Ferns | Bottom |
| 5 | Golden oats | Blue and pink bells | Bottom |

After hand edits use the [export instructions](../../../docs/terrain-art.md#editing-and-regenerating).
The author scripts can replace the connected sheets and the sprig sheet.
Keep the layered portraits and cutout studies as editable references.
