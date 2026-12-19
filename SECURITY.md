# Dependency audit exposure register

Audit snapshot: 2026-12-19, from `npm audit` against the committed dependency
tree.

## Remediated in this triage

- Removed unused direct dependencies and their unused type packages.
- Overrode `cross-spawn` to `^7.1.1`. The previously suggested `^7.0.6`
  remains inside the current vulnerable range, so it did not resolve the
  critical finding.
- Updated Electron to `45.8.2` and Electron Builder to `26.18.1`.
- Overrode `tar` to `^8.0.2`.
- Updated CI and desktop packaging to Node 22 to satisfy the patched package
  engine requirements.

These updates reduced the audit from 22 findings (1 critical, 6 high,
15 moderate) to 12 findings (0 critical, 0 high, 12 moderate).

## Remaining moderate findings and exposure rationale

The 12 remaining npm audit records are in the development-time Electron
packaging dependency graph, not in the web application's renderer dependency
set. `npm audit --omit=dev` reports zero vulnerabilities. The affected tools
execute on a maintainer machine or in desktop-release CI when packaging
installers. The app does not pass user-provided paths or archive data to these
tools, and browser users do not execute them. This limits exposure but does not
eliminate build-environment or supply-chain risk.

The omit-dev audit excludes Electron because it is declared as a development
dependency for packaging; the desktop app ships Electron `45.8.2`, which has
no remaining Electron advisory in the full audit.

The records are duplicate/inherited dependency-tree findings as well as leaf
package findings:

| Audit package(s) | Current version(s) | Exposure rationale |
| --- | --- | --- |
| `electron-builder`, `app-builder-lib`, `dmg-builder`, `electron-builder-squirrel-windows` | `26.18.1` | Used only to build desktop packages. The AppImage working-directory library-path issue (GHSA-7g7r-gx96-252g) is fixed upstream in `app-builder-lib@26.15.0`; this project uses 26.18.1. The audit still reports parent packages because of their flagged transitive dependencies. Keep the modern builder needed for Electron 45; reassess when upstream transitive fixes are available. |
| `@electron/asar`, `@electron/universal`, `electron-winstaller`, `temp`, `rimraf` | See lockfile | Transitive archive and temporary-file helpers used by installer generation. No application import or user-supplied archive reaches these tools. |
| `glob`, `minimatch`, `semver` | `glob@7.2.3`, `minimatch@10.2.6`, `semver@7.7.4` | The remaining leaf advisories concern glob ignore-pattern handling ([GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g)), minimatch matching behavior and resource use ([GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249), [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4)), and semver range parsing ([GHSA-rfgr-cjwv-66j6](https://github.com/advisories/GHSA-rfgr-cjwv-66j6)). They process build/package metadata, not renderer input. |

No finding is treated as an application-runtime guarantee of safety. Re-run
`npm audit` after dependency changes and revisit this register when the
Electron packaging dependency chain publishes compatible fixes.
