# Tom Wang

Personal site for GitHub Pages. The page, styles, and interactions live in
`index.html`, `style.css`, and `site.js`. Images, the silent simulation replay,
and both fonts are served locally from `assets/`.

## Preview

Run the following from the repository root and visit
[the local preview](http://127.0.0.1:8158/).

```sh
python3 -m http.server 8158 --bind 127.0.0.1
```

## GitHub Pages

Use the `tom05919/tom05919.github.io` repository. In **Settings → Pages**,
select **Deploy from a branch**, choose **main** and **/ (root)**, then save.
Push changes to `main` to update the site. The empty `.nojekyll` file enables
direct static file publishing. No build step is needed.

The font licenses for Inter and Newsreader are in `assets/`.

## Project Tre Flip

`tre-flip/` is a built copy of the Project Tre Flip website, served at
[tom05919.github.io/tre-flip](https://tom05919.github.io/tre-flip/). Edit it in
the `robot-skateboarder` project, not here, and build it again from there:

```sh
cd site && npx vite build --outDir ~/personal_website/tre-flip --emptyOutDir
```

The build empties the folder, so restore `tre-flip/licenses.txt` afterwards with
`git checkout tre-flip/licenses.txt`.
