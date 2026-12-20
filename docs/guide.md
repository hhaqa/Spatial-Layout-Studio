# Creator guide

[Back to Spatial Layout Studio](../README.md)

## Choose a starting point

Use **Sandbox preview** to explore layouts before touching a scene. **Create demo** adds a new group each time. Choose **Load demo** to work with an existing demo group instead.

For an existing gallery, select the artwork objects under a single parent and click **Use selection**. Exclude cameras, screen UI and tracking roots. Click **Release** before switching groups. Avoid editing the same transforms in Inspector during a live preview.

## Draw a trail

Select **Draw path**, then drag in one continuous stroke across the preview. Use **Finish path** if the editor is still in drawing mode. To redraw, click **Edit path**. Adjust **Radius** to resize the result. A tight loop can push points out of the drawing plane when Smart spacing is enabled.

## Make a rotating product display

Choose **Carousel** and clear any saved start with **Clear start**. Set **Seconds** to the duration of one revolution, then click **Export motion**. With a saved start, the animation travels to the target and back instead. Seconds controls the time for one leg of that trip. Changing alignment clears the stored start.

## Tune placement

- The center is the original mean position of the selection. Measurements are in local centimeters. Parent scaling changes world dimensions.
- **Smart spacing** estimates static bounds. It can increase the radius to separate objects. Inspect rotated meshes, nested assets, unusual pivots and the motion between layouts.
- Use **0** columns for automatic sizing. In Spiral, columns set the number of objects per turn.
- **Showcase** highlights the first object. Gray controls do not apply to the current layout.

## Troubleshooting

| Symptom | First check |
| --- | --- |
| The panel is missing | Confirm that the registered folder contains the plugin folder and that module.json is directly inside it. Remove duplicate registrations. |
| Export is disabled | Load the demo or connect a scene selection. For a transition, set a start and select another layout. |
| The imported group appears stationary | Check that you exported motion, expanded the package and added the group prefab. Run Preview with its script enabled. |
| The objects move in the wrong order | Keep the original direct child order and reconnect external scene references separately. |
| The scene changed while experimenting | Turn off Live scene preview. Use Restore originals before Release if you want to undo an applied layout. |

When reporting an issue, include your Lens Studio version, layout names, object count and the shortest steps that reproduce it. Remove private project data from screenshots.
