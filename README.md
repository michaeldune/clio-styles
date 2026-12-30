# Clio Styles

A plugin for [SimpliGen](https://www.simpligen.io/): browse 414 art styles on one subject, pick one, and make your own picture in it with Krea 2 Turbo. Pin any two pictures to compare them with a split slider.

This is a community plugin, not an official part of SimpliGen.

## Install

You need a SimpliGen version with plugin toolkit 1.4.0. It was tested on SimpliGen 1.104.4.

1. In SimpliGen, open **Settings > Plugins**.
2. Paste this repository's link and click **Add**.
3. Check the name and permissions, then confirm.

Clio Styles uses the Store's **Krea 2 Turbo** preset. If it isn't on your PC yet, the plugin shows an Install button (about 22 GB).

## Use it

1. Click a picture, then **Use this style**.
2. Type your subject. Leave out words like "photo of" or "drawing of": the style sets that.
3. Click **Run**. Keep the same seed to compare styles fairly.
4. Point at any picture and click the pin. With two pinned, click **Compare**.

## Permissions

- **Presets and run:** install and run Krea 2 Turbo on your PC.
- **Cloud:** run it on SimpliGen Cloud, which costs credits, if you choose Cloud. SimpliGen asks you to approve each cloud run.

## Credits

- **Style text:** compiled and shared by [u/Dear-Spend-2865](https://www.reddit.com/user/Dear-Spend-2865), with some entries written or rewritten by the Clio Style Library project.
- **Gallery design, previews and prompt format:** [Clio Style Library](https://github.com/lumenastrum/clio-style-preview) by lumenastrum and Clio.

The code is MIT ([LICENSE](LICENSE)). The style text is community-shared prompt text and is not covered by that license. SimpliGen's plugin toolkit is MIT too ([LICENSE-toolkit.txt](LICENSE-toolkit.txt)).

## Build

```
npm install
npm run build
npm test
```

`npm run build` writes `main.js` and `dist/simpligen-plugin.zip`. To take in a newer style library, run `npm run import -- <path to a clio-style-preview clone>`, then build again.
