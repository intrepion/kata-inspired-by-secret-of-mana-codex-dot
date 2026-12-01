# Authored Lanterns of the Wildheart coverage

With Node 24:

```sh
npm ci --prefix tools/coverage --ignore-scripts --no-audit --no-fund
npm run coverage
```

The report instruments the three authored game modules before TypeScript
emission. It runs the original domain suite and an app entry test through
actual player controls and persistence. DOM, Canvas, storage and Web Audio
are test doubles, not proof of browser layout, rendered pixels or device
audio. The report has no percentage gate. Shipped code, existing workflows
and the root dependency lock are unchanged.
