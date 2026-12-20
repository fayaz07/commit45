# Commit45

A static site for the 45-day Slotbook engineering plan. Days 1–40 contain the outlines from the draft. The roadmap reserves Days 41–45. The exercises refer to practice materials that still need to be authored.

## Run locally

Use Node.js and npm from the project root. The build and preview use only built-in Node.js modules. Run this command to build the pages and start the preview.

```sh
npm run dev
```

Open [Commit45](http://127.0.0.1:4545/). Use the same address and browser each time to keep access to your progress.

## Publish on GitHub Pages

1. In your GitHub repository, go to **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**.
2. Push the project, including `.github/workflows/pages.yml` and `site/assets/`, to `main`. The workflow runs `npm run build` and publishes only `site/`.
3. Open **Actions → Deploy Commit45 to GitHub Pages** to find the deployed URL. If you pushed before enabling Pages, choose **Run workflow** on `main`.

Each push to `main` rebuilds the site. To move progress from the local preview, export a backup there and import it on the published site.

## Edit a lesson

- Edit the numbered JSON file in `content/`. Use `content/01.json` as the example. Keep one entry per verification step in `checks`.
- To add a day, create the next consecutive file, starting with `content/41.json`. The build generates its roadmap link and updates navigation and availability.
- Edit `templates/day.html` to change the layout for every day. The homepage is in `templates/home.html` and the header, footer, and progress panel are in `templates/layout.html`.
- Run `npm run build` in a second terminal after editing content, templates, or `build.js`, then refresh the page. CSS, JavaScript, fonts and SVGs live directly in `site/assets/`.
- Publish the contents of `site/` to any static HTTP host after building. The pages use relative URLs, including under a subdirectory. Generated HTML is ignored by Git.

## Practice and sharing

- Edit `content/leetcode.json` to change the daily problems. Each day has a main Easy or Medium problem. Review days also have a Hard bonus. The slug builds the link to LeetCode. Completion is stored by numeric problem ID, so moving a problem preserves its status.
- Update the `milestone` in each lesson JSON file when the deliverable changes. The daily draft uses this sentence once all lesson checks pass. Until then, it describes the day's focus.
- The daily post and the recap in **My progress → Social post** are editable drafts. Copy your edits before leaving the page. Refreshing a draft replaces any edits with current progress. Private reflections stay out of the generated text.

## Progress

The browser stores checked items and notes in localStorage under `ship45.progress`. Each checked item is identified by a digest of its text, scoped to its day. Reordering checks leaves progress intact. Editing the wording of a check requires the learner to verify that check again. The script calculates completion and badges from checked items. It does not run the exercises.

Use **My progress → Export progress** before changing browsers, moving to a new host, or clearing site data. Importing a backup replaces existing progress after confirmation. No account or network service is involved.
