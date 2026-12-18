# Styling with the local Lumos implementation

`package.json` records Lumos 1.0.6. This project carries a subset of the Astro starter in source. Use the actual props in `src/components/Section.astro` and class definitions in `src/styles/`. Upstream examples include components and import paths absent here. Retain `src/styles/LUMOS-LICENSE`. [Official Lumos for Astro guide](https://github.com/lumosframework/lumos-for-astro/blob/main/LUMOS.md)

## Choosing a style

1. Start with the existing component API. For a centered section with less space between children, use `<Section align="center" gap="5">` as in Process. Section already emits the section and container classes.
2. Search `patterns.css` for reusable compositions and `utilities.css` for a single adjustment. Confirm the class exists locally. Prefer semantic theme variables such as `--text` and `--background` for surfaces that change theme.
3. For behavior or geometry specific to a component, add a scoped Astro style inside `@layer components`. Use existing size, gutter, spacing and radius tokens. Promote a rule to a shared pattern when multiple consumers need the same contract.
4. For a site-wide brand change, inspect `brand.css` and its base token definitions first. Keep font declarations in `fonts.css`. Check all affected themes before changing a shared value.

## Cascade

`Site.astro` imports `global.css`, which declares normal declaration priority from lowest to highest as **base → patterns → components → utilities**. Base includes framework defaults, fonts and brand overrides. Patterns include the section/container layout. Component styles describe local exceptions. Utilities can override all three layers. Unlayered normal author CSS outranks these layers. Diagnose the winning layer and token in browser tools before increasing specificity or adding an override. [Lumos Section](https://lumosframework.com/docs/components/section/) · [Astro styling](https://docs.astro.build/en/guides/styling/)
