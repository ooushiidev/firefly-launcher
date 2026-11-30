# ✨ Firefly Launcher

A cosy little Minecraft launcher for me and my mates. Windows only.

> 🚧 Very early days. Right now it's just the window and the screens. Nothing launches the game yet.

## Running it

You need [Node.js](https://nodejs.org) (LTS) installed.

```powershell
npm install    # first time only, or after pulling new changes
npm run dev    # opens Firefly
```

While `npm run dev` is running, saving a file updates Firefly straight away. Press **F12** in the window to open DevTools.

## Other commands

| Command | What it does |
| --- | --- |
| `npm run typecheck` | Checks the code for type mistakes |
| `npm run build` | Typechecks, then builds the app into `out/` |
| `npm run build:win` | Builds a Windows installer into `dist/` |

## Where things live

| Folder | What's in it |
| --- | --- |
| `src/main` | The "back end": the window, and later downloading and launching the game |
| `src/preload` | The safe bridge between the back end and the screens |
| `src/renderer` | Everything you see: screens, components, styles |
| `src/renderer/src/styles/theme.css` | **All colours, fonts and corner styles in one place**, so the look can be swapped easily |
| `src/shared` | Bits both sides use, like message names |
