# Clio Styles

A plugin for [SimpliGen](https://www.simpligen.io/): browse 1,614 art styles on one subject, pick one, and make your own picture in it with Krea 2 Turbo. Pin any two pictures to compare them with a split slider.

This is a community plugin, not an official part of SimpliGen.

## Install

You need a SimpliGen version with plugin toolkit 1.4.0. It was tested on SimpliGen 1.104.4.

1. In SimpliGen, open **Settings > Plugins**.
2. Paste this repository's link and click **Add**.
3. Check the name and permissions, then confirm.

Clio Styles uses the Store's **Krea 2 Turbo** preset. If it isn't on your PC yet, the plugin shows an Install button (about 22 GB).

## Use it

1. Search by name or pick a category, click a picture, then **Use this style**.
2. Type your subject. Leave out words like "photo of" or "drawing of": the style sets that.
3. Click **Run**. Keep the same seed to compare styles fairly.
4. Point at any picture and click the pin. With two pinned, click **Compare**.

### Tip: styles that copy a material

Styles like Gummy Candy Material Photograph or Needle Felt can change only the clothes and leave a real person's face. To turn the whole figure into the material:

- Say what it is made of: "a translucent gummy candy figure shaped like...". For Needle Felt, "a doll made to look like..." worked.
- Keep the subject short.
- Leave out colors, fabrics and skin, so the material can choose its own.

For example, with Gummy Candy Material Photograph: "A translucent gummy candy figure shaped like an old lighthouse keeper with his dog on a windy pier."

## Permissions

- **Presets and run:** install and run Krea 2 Turbo on your PC.
- **Cloud:** run it on SimpliGen Cloud, which costs credits, if you choose Cloud. SimpliGen asks you to approve each cloud run.

## Credits

- **Style text:** compiled and shared by [u/Dear-Spend-2865](https://www.reddit.com/user/Dear-Spend-2865), with some entries written or rewritten by the Clio Style Library project.
- **Added in 1.1.0:** 957 more of u/Dear-Spend-2865's styles, taken from the collection in [ComfyUI-skkut-utils](https://github.com/skkut/ComfyUI-skkut-utils) by skkut, and 243 from a Krea 2 style sheet shared in the community without an author's name.
- **Gallery design and prompt format, and the first 414 previews:** [Clio Style Library](https://github.com/lumenastrum/clio-style-preview) by lumenastrum and Clio. The 1,200 newer previews were made for this plugin with the same subject, seed and settings.

The code is MIT ([LICENSE](LICENSE)). The style text is community-shared prompt text and is not covered by that license. SimpliGen's plugin toolkit is MIT too ([LICENSE-toolkit.txt](LICENSE-toolkit.txt)).

## Build

```
npm install
npm run build
npm test
```

`npm run build` writes `main.js` and `dist/simpligen-plugin.zip`. To take in a newer style library, run `npm run import -- <path to a clio-style-preview clone>`, then build again. That replaces the first 414 styles; the ones added in 1.1.0 are in `src/more.json` and `more/`.
