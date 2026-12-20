# Spatial Layout Studio

Turn a wall of artwork into a floating sphere, curve a menu around the viewer, or arrange a collection along a path you draw. **Spatial Layout Studio** is a Lens Studio editor plugin for arranging and animating 3D objects, built with Specs creators in mind.

[**Download the plugin ZIP**](https://github.com/hhaqa/Spatial-Layout-Studio/raw/refs/heads/main/dist/Spatial%20Layout%20Studio.zip) · [**Try the animated example**](https://github.com/hhaqa/Spatial-Layout-Studio/raw/refs/heads/main/examples/Grid-to-Sphere.lspkg) · [Creator guide](docs/guide.md) · [Source](plugin/Spatial%20Layout%20Studio)

<p align="center">
  <img src="media/demo.gif" alt="Twelve colored tiles moving from a flat grid into a sphere in the Lens Studio plugin preview" width="550">
</p>

*Grid to sphere in the editor preview. The same twelve tiles keep their identity throughout the transition.*

## See it move first

Download [Grid-to-Sphere.lspkg](examples/Grid-to-Sphere.lspkg) and import it into **Assets** in a Lens Studio project. Expand the package in **Asset Browser** and drag the group prefab into your scene. Frame the group with a perspective camera and run Preview. The package includes a looping motion script and twelve tiles. You can play it without installing the plugin.

## Install the editor plugin

1. Unzip [Spatial Layout Studio.zip](dist/Spatial%20Layout%20Studio.zip) into a dedicated folder such as `MyPlugins`. Check that `MyPlugins/Spatial Layout Studio/module.json` exists.
2. In Lens Studio, open **Preferences → Plugins** and add the parent folder, `MyPlugins`. Register only one copy of the plugin.
3. Open **Window → Spatial Layout Studio → Spatial Layout Studio**. The plugin requests filesystem access to render previews, generate demo assets and write exports.

## Build your first transition

1. In a blank scene, click **Create demo** once. For your own work, select 2 to 200 3D objects sharing a parent in **Scene Hierarchy** and click **Use selection**.
2. Choose **Floating grid** and click **Set start**.
3. Choose **Sphere** and press **Play**. Drag across the preview to inspect the depth. Click **Front** to reset the view.
4. Click **Export motion**. Find your new `.lspkg` in **Spatial Exports** next to the project and import it into another project as described above.

[![Spatial Layout Studio panel showing the demo grid and layout controls](media/panel.jpg)](media/panel.jpg)

## Pick a layout

| What you want to build | Layouts to try |
| --- | --- |
| An art wall or a catalog | Floating grid, Honeycomb, Showcase |
| A menu or a tool palette | Curved wall, Spatial dock, Circle |
| A collection you can view from several angles | Cylinder, Carousel, Sphere |
| A sequence, a trail or a custom silhouette | Timeline, Spiral, Draw path |

The plugin positions objects. Add selection, tracking and other interactions in your Lens project.

## Preview, apply or export

| Control | What it changes |
| --- | --- |
| Live scene preview | Temporarily moves the scene objects. Switch it off before saving to revert uncommitted changes. |
| Apply layout | Keeps the target placement in your scene. |
| Restore originals | Returns objects to their initial placement while the session is active. |
| Export prefab | Saves a static copy of the target layout. |
| Export motion | Saves a looping animation with its script. Preserve the order of the group's direct children. |

See the [creator guide](docs/guide.md) for drawing paths, controlling spacing, exporting continuous rotation and troubleshooting.

## Compatibility and checks

Tested in **Lens Studio 5.25 on macOS**. The preview represents objects with stylized tiles. Verify object scale, readability and motion on your target hardware. Physical Specs testing is pending.

The [tests](tests) cover 432 layout configurations, all 144 layout transitions, continuous carousel rotation and 219 SVG outputs. Run them from the repository root with Node.js 22 or later and Python 3.

```sh
node --experimental-default-type=module tests/geometry.mjs
node --experimental-default-type=module tests/motion.mjs
node --experimental-default-type=module tests/art.mjs
```

[Download checksums](SHA256SUMS) · [Report an issue](https://github.com/hhaqa/Spatial-Layout-Studio/issues) · [Rights and notices](NOTICE.md)

Created by [@hhaqa](https://github.com/hhaqa). Explore [Sketch Studio](https://github.com/hhaqa/Sketch-Studio) and [UI Studio](https://github.com/hhaqa/UI-Studio).
