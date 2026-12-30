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
