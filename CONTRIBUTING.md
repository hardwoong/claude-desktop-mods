# Contributing to claude-desktop-mods

Thanks for your interest in contributing to **claude-desktop-mods**! Whether you want to add a new cat coat, contribute a new color theme, fix a bug, or add a brand-new Claude Desktop mod, pull requests are very welcome.

## Prerequisites

- [Claude Code CLI](https://docs.anthropic.com/en/docs/claude-code) installed (`claude` command available in your shell)
- Git

## Running Validation & Tests

Before opening a pull request, validate the marketplace manifest and run the test suite for every mod you touched:

```bash
claude plugin validate .
claude plugin test ./cat-status
claude plugin test ./memo-pane
claude plugin test ./night-owl-look
```

All tests must pass with zero validation errors.

## Great First Contribution: Add a New Cat Coat!

Adding a new coat to `cat-status` (e.g., Siamese, Russian Blue, Ginger, Tortoiseshell) is an easy, self-contained PR:

1. Add the coat key to `Coat` in `cat-status/types/index.d.ts`.
2. Define its color palette overrides (`L` light fur, `B` base fur, `D` stripes/shade, `C` belly/paws, `E` eyes) in `COATS` inside `cat-status/hooks/scene.ts`.
3. Register its display names and command aliases in `COATS`, `COAT_NAME`, and `COAT_WORD` inside `cat-status/hooks/register.tsx`.
4. Add a unit test in `cat-status/hooks/band.test.tsx` verifying the command reply and SVG palette colors.
5. Run `claude plugin test ./cat-status` and `claude plugin validate .`.

## Adding a New Mod or Theme

1. Create a new top-level folder (`<mod-name>/`) with `.claude-plugin/plugin.json`, `hooks/hooks.json`, hook implementation, and `hooks/*.test.ts(x)`.
2. Register it in `.claude-plugin/marketplace.json`.
3. Document its commands and `userConfig` options in `README.md` (and `README.ko.md` if comfortable — otherwise maintainers will translate).
4. Keep external dependencies minimal and make sure `claude plugin validate .` passes cleanly.

## License

By contributing, you agree that your contributions will be licensed under the repository's [MIT License](LICENSE).
