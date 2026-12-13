# AGENTS.md

The repository is described in [README.md](README.md): read it first.

- Build: `node src/build.mjs` (Node 22+, no dependencies). Commit the sources and the built pages together; never edit a built page by hand.
- Check: `node src/build.mjs --check`, what CI runs: the committed pages match the sources.
- Lint: `npm ci` once, then `npm run lint` (oxlint, config in `.oxlintrc.json`). CI fails on errors, not warnings. `npm run lint:fix` fixes what it can. Fix what it reports; turn a rule off in `.oxlintrc.json` only for a false positive, with a one-line reason.
