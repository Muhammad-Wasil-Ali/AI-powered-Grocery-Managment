# Expo Project Cleanup Audit

**Scope:** `[FOUND IN CODE]` App root `D:\AI Engineer\MYCODE\mycode` (contains `App.js` and `index.js`) and parent workspace `D:\AI Engineer\MYCODE`. `[FOUND IN CODE]` This audit was read-only; this report is the only file created for the audit.

## 1. Import graph

`[FOUND IN CODE]` A static graph was traced from `index.js` and `App.js` using relative ES imports/exports, `require()` and static `import()` edges. Files under `node_modules`, `.expo`, `dist`, `web-build` and `/scripts` were not treated as app-source graph nodes. Navigation route names expressed as strings are not module import edges.

**Reachable application JS files:** `[FOUND IN CODE]`

`App.js`, `index.js`, `AuthUI.js`, `BudgetEngine.js`, `BudgetForecast.js`, `BudgetPlan.js`, `CartLogic.js`, `ClinicalData.js`, `ClinicalEngine.js`, `Forecast.js`, `ForecastConfig.js`, `ForgotPasswordScreen.js`, `HomeScreen.js`, `LoginScreen.js`, `RecipeBook.js`, `Recommendations.js`, `Shopping.js`, `SignupScreen.js`, `Theme.js`, `UserProfile.js`, `Validators.js`, `WelcomeScreen.js`, `cartSync.js`, `firebaseConfig.js`.

**JS files not reachable from `index.js`/`App.js`, excluding `/scripts`:**

| Path | Evidence and recommendation |
|---|---|
| `ProfileScreen.js` | `[FOUND IN CODE]` No import/require edge or registered route was found; `PROJECT_REPORT.md` also records it as unregistered. `[INFERRED]` Keep in Table B until the owner confirms the profile editor is abandoned. |
| `ProfileSetupScreen.js` | `[FOUND IN CODE]` No import edge exists, but `SignupScreen.js:65`, `WelcomeScreen.js:41` and `LoginScreen.js:44` navigate to the string route `ProfileSetup`; `App.js` does not register that route. `[INFERRED]` Keep in Table B until the route mismatch is resolved. |
| `components/ImageBackground.js` | `[FOUND IN CODE]` Zero-byte file with no import/require reference. Listed in Table A. |
| `babel.config.js` | `[FOUND IN CODE]` Not an app import; it configures the Babel preset used to transform the app. Keep. |
| `metro.config.js` | `[FOUND IN CODE]` Not an app import; it extends Expo Metro config and adds `.cjs` resolution. Keep. |

`[FOUND IN CODE]` Four scripts exist under `scripts/`: `testBudgetEngine.js`, `testBudgetForecast.js`, `testCartLogic.js`, and `testClinicalEngine.js`. They are excluded from the import graph by request and are listed in Table C as tests to keep.

## 2. Asset reference audit

`[FOUND IN CODE]` References were searched across app source/config/document text for imports, `require()` and path strings, with `app.json` checked for Expo icon/splash/adaptive-icon/favicon entries.

| Asset | Size | Reference evidence |
|---|---:|---|
| `assets/adaptive-icon.png` | 17,547 B | `[FOUND IN CODE]` `app.json:14`, Android `adaptiveIcon.foregroundImage`. |
| `assets/bg.png` | 60,166 B | `[FOUND IN CODE]` No reference found in app source or config. `[INFERRED]` Could be an unreferenced design asset; Table B pending owner confirmation. |
| `assets/bg1.jpeg` | 59,598 B | `[FOUND IN CODE]` `HomeScreen.js:26` loads it with `require()`. |
| `assets/favicon.png` | 1,466 B | `[FOUND IN CODE]` `app.json:19`, web favicon. |
| `assets/icon.png` | 22,380 B | `[FOUND IN CODE]` `app.json:7`, Expo app icon. |
| `assets/splash-icon.png` | 17,547 B | `[FOUND IN CODE]` No reference found in app source or config; current `app.json` has no splash entry. `[INFERRED]` Could be retained design material; Table B pending owner confirmation. |
| `assets/data/all_recipes_data.json` | 26,156,236 B | `[FOUND IN CODE]` Imported by `RecipeBook.js:15`; keep. |

## 3. Config copies, backups, placeholders, generated folders and logs

### Table A — SAFE TO DELETE

`[INFERRED]` These are generated/re-creatable or inert placeholder items, and do not contain app source or app data. The commands at the end delete only these rows.

| Path | Size | Why | Evidence |
|---|---:|---|---|
| `node_modules/` | 541,241,177 B (50,827 files) | `[INFERRED]` Installed dependencies can be restored with `npm ci`; this folder is not needed in a GitHub source push. | `[FOUND IN CODE]` `package-lock.json` exists and `.gitignore:48` ignores this folder. |
| `.expo/` | 3,828 B (3 files) | `[INFERRED]` Local Expo state/cache can be regenerated. | `[FOUND IN CODE]` `.gitignore:49` ignores it; contents are local device/web state and generated README metadata. |
| `components/ImageBackground.js` | 0 B | `[INFERRED]` Empty source file with no runtime behavior. | `[FOUND IN CODE]` Static import search found no references; file is zero bytes. |

### Table B — PROBABLY SAFE (confirm with owner)

| Path | Size | Why | Risk if deleted |
|---|---:|---|---|
| `../app.json` | 63 B | `[FOUND IN CODE]` Duplicate parent Expo config; contains `expo-image` and `expo-status-bar` plugins, unlike the app-root config. | `[INFERRED]` Could belong to a separate parent-level project/setup. |
| `../package.json` | 896 B | `[FOUND IN CODE]` Duplicate parent manifest; its `main` is `App.js`, while `mycode/package.json` uses `index.js`; dependency versions differ. | `[INFERRED]` Deleting before selecting the intended Git/repo root could break parent-level commands. |
| `../package-lock.json` | 299,997 B | `[FOUND IN CODE]` Parent lockfile is separate from app lockfile (339,387 B) and resolves a different manifest. | `[INFERRED]` Parent project installs could stop being reproducible. |
| `../node_modules/` | 597,326,588 B (39,323 files) | `[FOUND IN CODE]` Parent-level dependency tree is separate from `mycode/node_modules`. | `[INFERRED]` Keep until confirming whether the parent manifest is still used. |
| `../.expo/` | 1,031 B (3 files) | `[FOUND IN CODE]` Parent-level Expo state/cache. | `[INFERRED]` Keep until confirming whether the parent directory is used as an Expo root. |
| `metro.config.js.bak` | 230 B | `[FOUND IN CODE]` Backup of Metro configuration; current file differs and the backup adds `unstable_enablePackageExports = false`. | `[INFERRED]` It may be a rollback copy needed to diagnose dependency resolution. |
| `Dockerfile` | 86 B | `[FOUND IN CODE]` Contains only `FROM alpine` and an echo command; no app script or build config references it. | `[INFERRED]` It may be a separate CI/CD class exercise artifact. |
| `index.html` | 82 B | `[FOUND IN CODE]` Contains only `<h1>Lab Assignment 1: CI/CD Setup</h1>` and is not referenced by app source/config. | `[INFERRED]` A separate static hosting or assignment workflow might depend on it. |
| `assets/bg.png` | 60,166 B | `[FOUND IN CODE]` No source/config reference found. | `[INFERRED]` It may be original design artwork kept for future use. |
| `assets/splash-icon.png` | 17,547 B | `[FOUND IN CODE]` No source/config reference found and no splash entry exists in `app.json`. | `[INFERRED]` It may be intended for a future splash screen. |
| `ProfileSetupScreen.js` | 2,916 B | `[FOUND IN CODE]` Static import graph cannot reach it, but multiple screens navigate to route name `ProfileSetup`. | `[INFERRED]` Deleting it would discard intended onboarding implementation while that navigation flow is unresolved. |
| `ProfileScreen.js` | 13,096 B | `[FOUND IN CODE]` No imports or registered route found. | `[INFERRED]` It may be planned profile editing functionality. |

`[FOUND IN CODE]` No `dist/` or `web-build/` folder was found under the app root. `[FOUND IN CODE]` No app/workspace log files were found outside generated dependency/cache folders. `[FOUND IN CODE]` The parent workspace contains only the parent manifests, `.expo/`, `node_modules/`, and the `mycode/` app folder; it has no parent `.gitignore`.

## 4. Dependency audit

`[FOUND IN CODE]` Direct source imports/requires were checked in app JS/JSX files (including tests); Babel preset and Expo config references are called out separately. `[FOUND IN CODE]` Direct source imports found: `@react-native-async-storage/async-storage`, `@react-navigation/native`, `@react-navigation/native-stack`, `@shopify/flash-list`, `expo`, `expo-linear-gradient`, `firebase`, `react`, `react-native`, `react-native-gesture-handler`, and `react-native-safe-area-context`.

`[FOUND IN CODE]` No direct source import/require was found for `@babel/runtime`, `@react-native-picker/picker`, `@react-navigation/drawer`, `expo-clipboard`, `expo-status-bar`, `react-dom`, `react-native-reanimated`, `react-native-screens`, `react-native-web`, `react-native-worklets`, or `babel-preset-expo`. `[FOUND IN CODE]` `babel-preset-expo` is named in `babel.config.js`; `expo-status-bar` is named in `app.json` plugins. `[INFERRED]` `react-dom` and `react-native-web` support Expo web; `react-native-screens` is part of the native-stack navigation runtime; `@babel/runtime` and the worklets/reanimated pair may be build/runtime support. These are not recommended for removal based only on a source-import search.

### Table D — UNUSED DEPENDENCIES (do not remove automatically)

| Package | Evidence | Removal command (do not run it) |
|---|---|---|
| `@react-native-picker/picker` | `[FOUND IN CODE]` Listed in `mycode/package.json`; no source import/require found. | `npm uninstall @react-native-picker/picker` |
| `@react-navigation/drawer` | `[FOUND IN CODE]` Listed in `mycode/package.json`; app uses native-stack and no drawer import/require was found. | `npm uninstall @react-navigation/drawer` |
| `expo-clipboard` | `[FOUND IN CODE]` Listed in `mycode/package.json`; no source import/require found. | `npm uninstall expo-clipboard` |
| `react-native-reanimated` | `[FOUND IN CODE]` Listed in `mycode/package.json`; no source import/require or Babel plugin use found. `[INFERRED]` Check any native/navigation peer expectations before removing. | `npm uninstall react-native-reanimated` |
| `react-native-worklets` | `[FOUND IN CODE]` Listed in `mycode/package.json`; no source import/require found. `[INFERRED]` It may be coupled to Reanimated; remove only after confirming the supported Expo dependency set. | `npm uninstall react-native-worklets` |

## 5. Large files

| Path | Size | Use |
|---|---:|---|
| `assets/data/all_recipes_data.json` | 26,156,236 B (about 24.95 MiB) | `[FOUND IN CODE]` Imported by `RecipeBook.js:15`; it provides recipe data and must stay unless the feature/data delivery is redesigned. |

`[FOUND IN CODE]` No other non-generated app/workspace file above 500 KB was found. Generated `node_modules` files were excluded from this source/data large-file listing and are separately reported in Table A/B.

## 6. Table C — MUST KEEP

| Path | Why |
|---|---|
| `index.js`, `App.js` | `[FOUND IN CODE]` Expo entry point and app navigation root. |
| Reachable screens and shared modules listed in Section 1 | `[FOUND IN CODE]` They are reachable from the app entry/navigation graph. |
| `BudgetEngine.js`, `BudgetForecast.js`, `CartLogic.js`, `cartSync.js`, `ClinicalData.js`, `ClinicalEngine.js`, `ForecastConfig.js`, `Validators.js`, `UserProfile.js` | `[FOUND IN CODE]` Runtime engines/data/config/helper modules are imported by app screens; clinical data and engine logic must remain intact. |
| `scripts/testBudgetEngine.js`, `scripts/testBudgetForecast.js`, `scripts/testCartLogic.js`, `scripts/testClinicalEngine.js` | `[FOUND IN CODE]` Existing regression/validation scripts; the requested graph method excludes `/scripts`, but they are useful to test and understand the app. |
| `CLINICAL_REVIEW.md`, `PROJECT_REPORT.md` | `[FOUND IN CODE]` Clinical review and project architecture/behavior documentation. |
| `package.json`, `package-lock.json`, `app.json`, `babel.config.js`, `metro.config.js`, `.gitignore` | `[FOUND IN CODE]` App dependency lock/config/build settings and ignore rules. |
| `assets/icon.png`, `assets/adaptive-icon.png`, `assets/favicon.png`, `assets/bg1.jpeg`, `assets/data/all_recipes_data.json` | `[FOUND IN CODE]` Referenced Expo/app assets and recipe data. |
| `README.md` (if present) | `[FOUND IN CODE]` No README exists at the app or parent root; `.expo/README.md` is inside generated cache. `[INFERRED]` Keep a project README if one is added as onboarding/documentation. |

## 7. Table F — `.gitignore` gaps

| Location | Finding |
|---|---|
| `mycode/.gitignore` | `[FOUND IN CODE]` Covers `node_modules/`, `.expo/`, `dist/`, `web-build/`, `.env`, `.env.*`, and `*.log` (lines 47–55, plus earlier duplicate entries). No requested app-root ignore pattern is missing. |
| Parent workspace `D:\AI Engineer\MYCODE` | `[FOUND IN CODE]` No parent `.gitignore` exists. `[INFERRED]` If the GitHub repository root is the parent workspace, its `node_modules/`, `.expo/`, `.env`, logs, and build output are not protected by a parent-level ignore file. Decide the repository root before pushing. |

## 8. Table E — SECRETS FOUND

| File:line | Type | Recommended fix |
|---|---|---|
| `firebaseConfig.js:9 (AIza***)` | `[FOUND IN CODE]` Firebase client API key pattern. | `[INFERRED]` Treat Firebase web API keys as public identifiers, restrict the key to intended APIs/apps, and enforce access through Firebase rules. If it was intended as a private credential, rotate it and move privileged operations server-side. |
| `Recommendations.js:13 (gsk_***)` | `[FOUND IN CODE]` Groq-style API token pattern in client source. | `[INFERRED]` Revoke/rotate the exposed token and move AI calls behind a server-side endpoint using a server secret; do not ship the replacement in the Expo bundle. |

`[FOUND IN CODE]` The `ProfileScreen.js` password keyword match is a UI state/variable, not a literal credential; no value from it is reproduced here.

## Review before deleting

**REVIEW BEFORE RUNNING — this block is provided only; it was not run.** `[INFERRED]` Run from the current app location to remove only the Table A items. The `node_modules` folder will need to be restored with `npm ci` before running the app or dependency-based checks.

```powershell
Set-Location -LiteralPath 'D:\AI Engineer\MYCODE\mycode'
Remove-Item -LiteralPath '.\node_modules' -Recurse -Force
Remove-Item -LiteralPath '.\.expo' -Recurse -Force
Remove-Item -LiteralPath '.\components\ImageBackground.js' -Force
```
