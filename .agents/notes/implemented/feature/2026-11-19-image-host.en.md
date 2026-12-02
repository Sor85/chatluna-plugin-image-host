# Agent Note: Image host plugin

Status: implemented

## Problem

A ChatLuna v2 plugin is needed to upload and categorize images in a WebUI sidebar page, let the bot use them through a visible, editable prompt, send a random image with `/category` and a specific one with `/category/file`, deduplicate images within a category, and avoid repeats when sending at random. Follow-up: no chat commands, all plugin settings move into the sidebar page, a category can be limited to random sending, and single images can be hidden from the bot.

## Decision

- Disk is the source of truth: `images/<category>/<file>`; `meta.json` only keeps settings, descriptions, category and image visibility, the random-only flag, the prompt template and a hash cache (`ImageLibrary` in `src/library.ts`). Mutations run serially, then atomically write the metadata and refresh the `image-host.library` state.
- No custom reply element: the bot sends images with v2's built-in `<img src>`, using HTTP URLs. `/image-host/raw/:category` (random) and `/image-host/raw/:category/:file` (specific) in `src/public.ts` need no login and serves only bot-visible categories; v2 hands http URLs to the platform unchanged, so no `fs:read` grant is needed and it works when the platform runs on another machine (set the `baseUrl` setting to an address the platform can reach). `src/prompt.ts` registers a context-zone prompt block `image-host` on every agent at `chatluna/agent-open` (agents already open are covered through `ctx.agents.list()`). In the template, `{url}` expands to the image root URL and `{categories}` to the visible categories and file names; it renders every turn, is resent only on change, and injects nothing when empty. The default template only gives the image URL and list, without teaching `<img>` usage, since v2 already injects its built-in element instructions. The template is edited and previewed in the sidebar page.
- No chat commands: `/category` and `/category/file` live on the image URL, which the bot writes into `<img src>`, so the plugin no longer depends on Koishi.
- The plugin has no config fields; `Config` is an empty schema, because the plugin manager falls back to a raw YAML editor without a schema; the host renders neither an object without visible fields nor its description, so the notice pointing to the settings tab is mounted by the client through the `plugin.config` slot (`client/plugin-config-notice.tsx`): settings live under `settings` in `meta.json`, storing only values that differ from `DEFAULT_SETTINGS`, saved through `image-host.settings.save`, and read from `library.settings` on every use so they apply at once. The data folder is fixed at `data/chatluna/image-host` because the settings are stored in it.
- Visibility has two levels, both set on the images page: a random-only category is listed in the prompt without file names (marked 「只能随机」) and its specific image URLs return 404; an image hidden from the bot is left out of the prompt and random picks, and its URL returns 404. Hidden images are stored by file name under the category's `hidden` metadata and follow the image on rename or move. The former "files listed in prompt" setting is removed, so the prompt lists every visible file name; the old value in `meta.json` is ignored on read and cleared on the next save.
- Deduplication is by SHA-256 within one category: uploads skip duplicates, cross-category moves refuse them, `dedupe()` removes existing ones. Random URLs use one shuffle bag per category: no repeats within a round and no back-to-back repeat across rounds.
- The page (`client/`) registers `/image-host/:category?` via `ctx.slots.route`; uploads are Base64 actions batched by the client; previews use `/image-host/files/:category/:file`, outside `/api` and guarded by the login cookie.
- Page refinements: images can be multi-selected and hidden, shown or deleted in bulk (reusing the `expose`/`delete` actions, which already take file arrays, so no new server API); uploads show progress and only one runs at a time; dragging shows a drop overlay; images sort by name, newest or size, and the preview steps with the arrow keys; the category visibility switches and public URLs share one access bar; copying uses the ui-kit `useCopyText`, since `navigator.clipboard` is missing over LAN HTTP; the prompt and settings save with ⌘S / Ctrl+S, and the prompt shows its 8000-character limit.
- `package.json` must not list `koishi` in `peerDependencies`; otherwise the host wraps the plugin as a legacy Koishi plugin and `ctx.server` becomes a Koa facade.

## Alternatives considered

- A database table for the index: another state to keep in sync with the disk, and copying files into folders gets harder.
- Chat commands (a prepended middleware matching prefix + category): implemented, then removed on request; they duplicate the image URLs and must handle clashes with existing commands.
- Keeping the "files listed in prompt" limit: it only truncates and cannot pick by category or image; replaced on request by category- and image-level visibility.
- Settings in the host plugin config: edited in the plugin manager and need a plugin reload; moved into the sidebar page on request.
- An LLM tool for sending: one extra tool round trip per image; `<img>` sits inline in the message.
- A custom `<image-host>` reply element: hides disk paths and lets the plugin pick at random, but duplicates the built-in `<img>`; adding expressions was ruled out.
- Absolute local paths in the prompt: they need an `fs:read` grant and expose the host's folder layout; switched to HTTP URLs as requested.
- Signed public URLs: platform downloads carry no credentials, and signing needs a key and expiry handling; serving only bot-visible categories is enough.

## Consequences

- Shuffle bags live in memory and restart after a host restart; only random URLs use them.
- Plugin config entries from earlier versions in the host config no longer apply; settings must be set again in the page.
- Images in bot-visible categories can be downloaded by anyone who can reach the server, without logging in; turn off "visible to bot" for categories that should stay private.
- `ctx.server.baseUrl` is `127.0.0.1` when listening on `0.0.0.0`, so the image server address must be set when the platform runs elsewhere.
- The same image may exist in several categories.
- Without a file limit, a category with many images makes the prompt long; set it to random only.
- The sandbox script `scripts/verify-sandbox.mjs` needs a bot-visible category with three images of different sizes.
