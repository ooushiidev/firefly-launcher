# ✨ Firefly Launcher

[![Check](https://github.com/ooushiidev/firefly-launcher/actions/workflows/check.yml/badge.svg)](https://github.com/ooushiidev/firefly-launcher/actions/workflows/check.yml)

A cosy little Minecraft launcher for me and my mates. Windows only.

> 🚧 Very early days. There's a temporary **Test launch** button that downloads the latest Minecraft and opens it (offline, singleplayer). Real instances are next.

## Running it

You need [Node.js](https://nodejs.org) (LTS) installed.

```powershell
npm install    # first time only, or after pulling new changes
npm run dev    # opens Firefly
```

While `npm run dev` is running, saving a file updates Firefly straight away. Press **F12** in the window to open DevTools.

## Other commands

| Command             | What it does                                                            |
| ------------------- | ----------------------------------------------------------------------- |
| `npm run check`     | Runs everything below in one go (the same as GitHub does on every push) |
| `npm run typecheck` | Checks the code for type mistakes                                       |
| `npm run lint`      | Looks for bugs and bad habits (`lint:fix` fixes what it can)            |
| `npm run format`    | Tidies the formatting of every file                                     |
| `npm run test`      | Runs the tests (`test:watch` keeps re-running as you save)              |
| `npm run build`     | Typechecks, then builds the app into `out/`                             |
| `npm run build:win` | Builds a Windows installer into `dist/`                                 |

## Where things live

| Folder                              | What's in it                                                                             |
| ----------------------------------- | ---------------------------------------------------------------------------------------- |
| `src/main`                          | The "back end": the window, and later downloading and launching the game                 |
| `src/preload`                       | The safe bridge between the back end and the screens                                     |
| `src/renderer`                      | Everything you see: screens, components, styles                                          |
| `src/renderer/src/styles/theme.css` | **All colours, fonts and corner styles in one place**, so the look can be swapped easily |
| `src/shared`                        | Bits both sides use, like message names                                                  |

## Posting to "What's new"

The posts in Firefly's **What's new** tab come from [`news.json`](news.json) in this repo.

1. Open `news.json` on GitHub and click the ✏️ pencil to edit it
2. Copy one of the posts and paste it at the top of the list, then change it:
   - `id`: something unique that never changes, like `2026-12-24-christmas`
   - `date`: `YYYY-MM-DD`
   - `tag`: a little label like `New`, `Update`, `Fix` or `News` (optional)
   - `title`, `body` (a blank line starts a new paragraph) and `items` (bullet points, optional)
3. Click **Commit changes**

Everyone's Firefly picks it up the next time it opens, and shows a little dot on **What's new** until they've seen it. If someone's offline, Firefly shows the posts it came with instead.
