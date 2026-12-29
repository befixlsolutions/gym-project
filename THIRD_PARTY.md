# Third-party work in Aaroh

## Exercise art and data: RepDB

- Source: https://github.com/RepDB/exercise-dataset, pinned in `scripts/fetch-media.mjs`
- Licence: RepDB Free Tier License v1.0. Free inside apps, including paid ones, with a visible credit.
- Credit shown in the app footer and in the library: Exercise data by [RepDB (repdb.co)](https://repdb.co)
- The files are downloaded when the app is built and are not stored in this repository, because the licence does not allow republishing them as a dataset. Do not commit `client/public/repdb`.
- The images may not be used as input for generative AI.

## Body map shapes: react-body-highlighter

Used in `client/src/motion/bodyShapes.ts`. Source: https://github.com/giavinh79/react-body-highlighter

> MIT License
>
> Copyright (c) 2020 GV79
>
> Permission is hereby granted, free of charge, to any person obtaining a copy
> of this software and associated documentation files (the "Software"), to deal
> in the Software without restriction, including without limitation the rights
> to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
> copies of the Software, and to permit persons to whom the Software is
> furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all
> copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
> IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
> FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
> AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
> LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
> OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
> SOFTWARE.
## Food values: Indian Nutrient Databank (INDB)

- 28 foods in `shared/foods.ts`, one serving each. Source: https://github.com/lindsayjaacks/Indian-Nutrient-Databank-INDB-
- Paper: Vijayakumar A, Dubasi HB, Awasthi A, Jaacks LM. Development of an Indian Food Composition Database. Current Developments in Nutrition, 2024.
- **Open point:** the paper describes the databank as open access, but the repository does not state a licence. Confirm the terms with the authors before a paid launch.

## Pose model: MediaPipe Pose Landmarker (lite)

Copyright Google LLC, Apache License 2.0. See `client/public/models/NOTICE`.

## Fonts: Anek Latin and Anek Devanagari

By Ek Type, SIL Open Font License 1.1, through the `@fontsource-variable` packages.

## The motion figure

`client/src/motion/rig.ts` was written for Aaroh. It has no outside licence.
