# Grocery Recommendation and Budget Planning System (Budget Bot)

**Scope:** [FOUND IN CODE] Read-only inspection of the Expo source, workspace manifests, and bundled recipe data. No existing files were modified. This report is the only file created. Generated `node_modules` and `.expo` contents are excluded.

## 1. PROJECT OVERVIEW

- [FOUND IN CODE] The app offers email/password auth, grocery planning, cart management, recipe browsing, health-advice chat, and budget history/forecast. Entry/navigation: `mycode/App.js:14-23,54-63`; home menu: `mycode/HomeScreen.js:34-54`.
- [FOUND IN CODE] Stack: Expo `~58.0.26`, React Native `0.88.1`, React `19.3.0`, JavaScript, React Navigation Native Stack, Firebase JS SDK, Picker, FlashList, Linear Gradient. Actual app manifest: `mycode/package.json`; platform config: `mycode/app.json`.
- [FOUND IN CODE] Navigation: `@react-navigation/native` and `@react-navigation/native-stack`; declared in `mycode/App.js:6-7,25,49-64`.
- [FOUND IN CODE] State: React hooks and a module-level in-memory cart store (`mycode/cartSync.js:64-104`). No Redux, Zustand, MobX, or context state manager found.
- [FOUND IN CODE] Firebase Auth, Firestore and Realtime Database are initialized at `mycode/firebaseConfig.js:1-6,18-36`. Firestore operations are in `UserProfile.js:25-50`, `BudgetPlan.js:556-565`, and `Forecast.js:228-280`. No Node/Python backend source found.
- [FOUND IN CODE] AI endpoints called directly by the app: Groq (`Recommendations.js:13-45`) and two Hugging Face Gradio Spaces (`BudgetPlan.js:348-370`; `Forecast.js:104-175`).
- [FOUND IN CODE] Run from the Expo app folder:
  ```powershell
  cd C:\Users\wasil\Downloads\MYCODE\MYCODE\mycode
  npm install
  npx expo start
  ```
  [FOUND IN CODE] App scripts include `start`, `android`, `ios`, `web` (`mycode/package.json`). No `.env` use or separate backend command found. Firebase config and Groq credential are hardcoded; actual keys are not reproduced here. `mycode/Dockerfile` only echoes Hello World. [FOUND IN CODE] Expo config declares iOS, Android, and web targets (`mycode/app.json:1-28`); that does not establish deployment/publication.

## 2. FOLDER STRUCTURE

[FOUND IN CODE] Tree to three levels; descriptions are directly tied to imports/use:

```text
workspace/
├── package.json, package-lock.json  # Divergent root manifests/lockfile
├── app.json                         # Minimal duplicate Expo config
└── mycode/                          # Actual Expo app root
    ├── App.js, index.js             # Auth gate, stack, Expo registration
    ├── app.json                     # Expo platform/app config
    ├── package.json, package-lock.json # App dependencies and lock
    ├── babel.config.js              # Expo Babel preset
    ├── metro.config.js(.bak)        # Metro config and old backup
    ├── Dockerfile, index.html       # Placeholder Docker command / CI assignment heading
    ├── firebaseConfig.js            # Firebase project initialization
    ├── AuthUI.js, Theme.js          # Shared authentication UI and theme
    ├── Validators.js, UserProfile.js # Validation and Firestore profile helpers
    ├── WelcomeScreen.js             # Startup animation and auth/profile routing
    ├── LoginScreen.js, SignupScreen.js, ForgotPasswordScreen.js
    ├── ProfileSetupScreen.js, ProfileScreen.js # Setup/edit profile
    ├── HomeScreen.js                # Feature menu/logout
    ├── BudgetPlan.js                # Grocery generation, rules, prices, cart UI
    ├── cartSync.js, Shopping.js     # In-memory shared cart and retailer links
    ├── Forecast.js                  # Saved-list history and HF forecast
    ├── RecipeBook.js                # Search/filter/detail view of bundled recipes
    ├── Recommendations.js           # Groq health-advice chat
    ├── components/ImageBackground.js # Shared visual component
    └── assets/
        ├── data/all_recipes_data.json # 9,997 recipe records
        └── *.png, *.jpeg            # Icons, backgrounds, splash assets
```

- [FOUND IN CODE] No Python/Node backend, training notebooks, model weights, `requirements.txt`, or model training scripts were found. `node_modules` and `.expo` are generated/dependency folders.

## 3. SCREEN AND NAVIGATION MAP

| Screen/file | Flow and evidence | Module |
|---|---|---|
| Welcome — `WelcomeScreen.js` | [FOUND IN CODE] Initial route; 3.5s animation then Login or profile lookup and Home/ProfileSetup (`App.js:50-55`; `WelcomeScreen.js:25-57`). | [INFERRED] Entry/auth gate. |
| Login — `LoginScreen.js` | [FOUND IN CODE] From Welcome; links Signup/ForgotPassword; successful login checks profile (`LoginScreen.js:25-56,88-97`). | [INFERRED] Account. |
| Signup — `SignupScreen.js` | [FOUND IN CODE] From Login; success routes to ProfileSetup (`SignupScreen.js:32-47,111-113`). | [INFERRED] Account. |
| Forgot Password — `ForgotPasswordScreen.js` | [FOUND IN CODE] From Login; sends Firebase reset link (`ForgotPasswordScreen.js:24-38`). | [INFERRED] Account. |
| Profile Setup — `ProfileSetupScreen.js` | [FOUND IN CODE] Used by signup/welcome/login; saves profile (`ProfileSetupScreen.js:19-43`). Not registered in `App.js:54-63`. | [INFERRED] Onboarding. |
| Home — `HomeScreen.js` | [FOUND IN CODE] Links to BudgetPlan, Recommendations, RecipeBook, Forecast, Shopping; logout to Signup (`HomeScreen.js:10-17,34-54`). | [INFERRED] Hub. |
| Budget/Grocery — `BudgetPlan.js` | [FOUND IN CODE] Budget/family/diet/list/cart (`BudgetPlan.js:415-475,596-675`). | [INFERRED] Module 2 equivalent. |
| Recommendations — `Recommendations.js` | [FOUND IN CODE] Groq health chat (`Recommendations.js:16-45`). | [INFERRED] Health module. |
| Recipe Book — `RecipeBook.js` | [FOUND IN CODE] Uses bundled JSON (`RecipeBook.js:15,57-82`). | [INFERRED] Recipe module. |
| Forecast — `Forecast.js` | [FOUND IN CODE] Reads saved lists and calls HF model (`Forecast.js:228-325`); source comment calls it Module 5 (`Forecast.js:2-7`). | [FOUND IN CODE] Module 5. |
| Shopping — `Shopping.js` | [FOUND IN CODE] Subscribes to cart store, shares list and opens retailer URLs (`Shopping.js:77-118`); cartSync comment calls it Module 6 (`cartSync.js:4-7`). | [FOUND IN CODE] Module 6. |
| Profile — `ProfileScreen.js` | [FOUND IN CODE] Profile editing code exists but no registered route or Home entry found. | [INFERRED] Account settings. |

[FOUND IN CODE] `App.js:54-63` registers Welcome, Login, Signup, ForgotPassword, Home, Shopping, BudgetPlan, Forecast, RecipeBook, Recommendations; it omits `ProfileSetup` and `ProfileScreen`. Calls targeting ProfileSetup therefore reference an undeclared route.

## 4. ML / AI MODELS

### Groq health chat

- [FOUND IN CODE] Model ID `openai/gpt-oss-120b`; endpoint `https://api.groq.com/openai/v1/chat/completions`; defined/called in `Recommendations.js:13-45`. This is a remote model call through Groq, not a local model.
- [FOUND IN CODE] Input is `messages` (system prompt + chat) and `max_tokens:300`, `temperature:0.5` (`Recommendations.js:30-42`). Example user input visible in UI: `Back pain, Cough, Fever...` (`Recommendations.js:87`); trimmed input is sent as user role (`:16-20`). Output is read from `choices[0].message` (`:45-48`). [INFERRED] The system is intended to return brief health guidance.
- [FOUND IN CODE] Prompt asks for one exercise, home remedy, avoid list, and meal recipe; asks clarifying question on vague symptoms and forbids medicines (`Recommendations.js:34-35`). Training/fine-tuning/data/metrics: **NOT FOUND**.
- [FOUND IN CODE] A Groq API key is embedded at line 13; omitted here. [INFERRED] Treat as exposed and rotate; keep replacement in a backend secret.
- [FOUND IN CODE] Code does not check `response.ok` or surface provider errors (`:23-50`).

### Hugging Face grocery generator

- [FOUND IN CODE] Underlying model ID/file: **NOT FOUND**. Space endpoint `https://zainabkhan20-grocery.hf.space/gradio_api/call/generate_grocery_list` (`BudgetPlan.js:348-350`). Runs remotely via POST then event GET (`:352-370`).
- [FOUND IN CODE] Input `{data:[Number(budget),Number(family),diet,false]}` (`:352-358`); screen defaults are 5000, 3, Normal (`:415-418`). Output is expected as text parsed from `PKR`-containing lines (`:477-515`). [INFERRED] Example input is `[5000,3,"Normal",false]`; illustrative output format `Rice 360 PKR` is not a captured response.
- [FOUND IN CODE] Purpose: suggest grocery items for budget/family/diet (`:346-347,518-550`). Model training and dataset: **NOT FOUND**. Local catalog/filtering follows the API; fallback runs if API fails (`:524-550`). Retry exists, but no request timeout (`:348-409`).

### Hugging Face budget forecast

- [FOUND IN CODE] Underlying model ID/file and training details: **NOT FOUND**. Space `https://zainabkhan20-monthly-forcasting.hf.space`, API `/gradio_api/call/forecast_with_csv` (`Forecast.js:104-106,158-175`). Runs remotely; CSV upload, predict, poll flow at `:122-193`.
- [FOUND IN CODE] Input CSV columns are `month,monthly_budget_pkr`; client constructs a CSV with one row for the selected month's total (`Forecast.js:312-315`). Output expected as table with `predicted_monthly_budget_pkr` (`:196-212`). [INFERRED] Shape example: `YYYY-MM-28,<monthly total>`; real values depend on account history.
- [FOUND IN CODE] Purpose: estimate next-month budget (`Forecast.js:294-325`). Client loads/aggregates history but sends only one month to predictor (`:228-315`). No training assets, metrics, or inflation code found. [INFERRED] Forecast quality from a single point is questionable; server-side training is unknown.

### Rule-based logic and data

- [FOUND IN CODE] `CATALOG`, `SUGARY`, `CARBS`, `DIET_PLANS` are explicit rules (`BudgetPlan.js:178-261`); `applyDietPlan()` filters/adds items and enforces budget (`:275-343`). This is not a trained model.
- [FOUND IN CODE] Hardcoded plan count targets Normal 15, Diabetic 18, Keto 20, Vegetarian 22 (`:227-260`); price parser accepts values strictly between 10 and 15000 (`:88-93`). Budget cap and top-up are at `:305-329`. No clinical nutrition thresholds are used in grocery decisions.
- [FOUND IN CODE] Diabetic regex contains `sugar`, `cheeni`, `gur`, `jaggery`, sweets and related words; ban is applied to parsed item names (`:222-241,280-285`). **Why an observed Diabetic grocery list contains sugar: NOT FOUND in this repository’s local filtering logic.** Its filter appears to remove such names. [FOUND IN CODE] RecipeBook displays dataset ingredients without condition filtering (`RecipeBook.js:171-178`); recipe data can include sugar. This is a possible distinct source, not proven to be the user’s observation.

## 5. MODULE 2: GROCERY LIST AND CART

1. [FOUND IN CODE] Inputs/defaults: budget 5000, family size 3, Normal (`BudgetPlan.js:415-425`); controls and options at `:596-615` (Normal, Diabetic, Keto, Vegetarian).
2. [FOUND IN CODE] On mount, `fetchLivePrices()` runs once and stores results in `liveMapRef` (`BudgetPlan.js:429-437`).
3. [FOUND IN CODE] Generate clears cart, calls Hugging Face with budget/family/diet and retries (`:518-540,348-409`).
4. [FOUND IN CODE] `parseAIResponse()` extracts summary values and lines containing `PKR`, deduplicates item names, and substitutes a live price when available (`:477-515`). [INFERRED] A model item line lacking `PKR` is ignored.
5. [FOUND IN CODE] `applyDietPlan()` removes banned names, adds must-have items, trims over-budget trailing items, then adds extras until target/budget limit (`:275-343`). Final list is saved to state and Firestore (`:548-565`).
6. [FOUND IN CODE] Quantities start at zero (`cart={}` at `:421`, rendered `cart[item.name]||0` at `:646`); +/- uses `updateCart()` (`:465-475,643-649`). Generation resets cart (`:520`).
7. [FOUND IN CODE] Screen cart total is sum(round(price) × quantity) (`:444-455`). `cartSync.buildCartItems()` creates line totals (`cartSync.js:36-58`); Shopping sums them (`Shopping.js:102-103`). Cart share is `Shopping.js:66-71,105-115`. Cart is memory only, not persisted (`cartSync.js:11-15,64-104`).

### Thresholds, totals, and reported behaviors

- [FOUND IN CODE] Current “thresholds” are item-count targets (Normal 15, Diabetic 18, Keto 20, Vegetarian 22), not clinical thresholds (`BudgetPlan.js:227-260`). Budget is user input and gates trimming/additions (`:305-329`). No glucose/sugar/sodium/saturated-fat/cholesterol thresholds used.
- [FOUND IN CODE] AI summaries are parsed as text; if local rules change the list, total is recomputed from listed prices (`:480-489,305-340`). [INFERRED] The untouched model summary may disagree with list item prices, so totals can be inconsistent.
- [FOUND IN CODE] Cart-add limit uses parsed model `totalCost`, not directly the entered budget (`:457-473,634-648`). [INFERRED] Missing or inaccurate summary may disable/allow cart additions incorrectly.
- [FOUND IN CODE] **Normal list returns few items: exact cause NOT FOUND.** Code has no Normal must-haves, target 15 and 16 extras (`:228-234`); parser starts from AI items and additions require uniqueness/budget fit (`:287-329`). [INFERRED] Low budget, duplicate model results, or formatting mismatch could contribute, but source cannot prove a specific run’s cause.
- [FOUND IN CODE] **Diabetic sugar: exact cause NOT FOUND.** Local grocery ban explicitly contains sugar terms and is applied to generated item names (`:222-241,280-285`). Recipe data is separate and RecipeBook does not apply health filters (`RecipeBook.js:80-82,171-178`). The external Space source is unavailable here.

### Recipe dataset

- [FOUND IN CODE] `mycode/assets/data/all_recipes_data.json` is imported by `RecipeBook.js:15`; direct inspection found 9,997 JSON records.
- [FOUND IN CODE] Fields: `recipe_id`, `recipe_name`, `cuisine`, `category`, `cooking_method`, `difficulty`, `prep_time_minutes`, `cook_time_minutes`, `total_time_minutes`, `servings`, `spice_level`, `meal_type`, `is_vegetarian`, `is_vegan`, `is_gluten_free`, `is_halal`, `rating`, `review_count`, `calories_per_serving`, `estimated_cost_usd`, `date_added`, `is_traditional`, `is_festival_special`, `nutrition`, `ingredients`, `steps`.
- [FOUND IN CODE] Category counts: Main Course 1,583; Appetizers 1,283; Bread 1,283; Desserts 1,583; Beverages 1,083; Street Food 833; Snacks 883; Fish Dishes 300; Rice Dishes 500; Indo-Chinese 333; Modern Fusion 333. Ingredient groups observed: Vegetables, Others, Proteins, Liquids, Grains, Aromatics, Dairy, Spices.
- [FOUND IN CODE] All 9,997 records have `nutrition`; observed fields: calories, protein_g, carbohydrates_g, fat_g, fiber_g, sugar_g, sodium_mg, cholesterol_mg, vitamin_a_percent, vitamin_c_percent, calcium_percent, iron_percent. Cost field is `estimated_cost_usd`; no grocery PKR price field. This dataset is not read by BudgetPlan (`RecipeBook.js:15`; grocery catalog/rules `BudgetPlan.js:178-343`).

## 6. PRICE UPDATES

- [FOUND IN CODE] Price source is a fixed Business Recorder article URL (`BudgetPlan.js:32-34`) and hardcoded phrase/regex rules (`:36-82`), not a live market API.
- [FOUND IN CODE] Built-in `fetch` downloads HTML, with 10s abort timer and User-Agent/Accept headers (`:140-161`). HTML is stripped and narrowed around `PESHAWAR`/copyright (`:95-109`); regex parses prices (`:112-138`). No scraping library found.
- [FOUND IN CODE] Fetch runs once at BudgetPlan mount (`:429-437`); output is held in memory only. No dataset/DB price update occurs. Missing values use hardcoded catalog estimates (`:178-219,266-272`).
- [INFERRED] Dependence on one article’s wording and Peshawar section risks staleness/geographic mismatch for Attock. [FOUND IN CODE] No Attock/Punjab live-food-price API configured.

## 7. MODULE 5: LISTS AND FORECAST

- [FOUND IN CODE] Generated lists are written to Firestore `grocery_recommendations` with `userEmail`, `userBudget`, `familyMembers`, `dietCategory`, `generatedItems`, `apiStats`, `source`, `timestamp` (`BudgetPlan.js:555-565`). Forecast filters by user email and derives date/cost/items (`Forecast.js:228-288`).
- [FOUND IN CODE] Forecast UI offers Day-wise and Month-wise tabs (`Forecast.js:374-424`) and monthly aggregates. It selects the latest completed month (or latest available) then submits only that month as a one-row CSV (`:301-315`).
- [FOUND IN CODE] Predictor endpoint is the HF Space `/gradio_api/call/forecast_with_csv`; model ID/training dataset/algorithm/metrics **NOT FOUND** (`Forecast.js:104-106,122-212`). No client inflation rate or inflation adjustment found. Remote internals are **NOT FOUND**.
- [FOUND IN CODE] To show only monthly lists: Day-wise tab/panel at `Forecast.js:374-409`; Monthly panel at `:410-424`; selected initial tab near `:225-226`. If forecasting must use monthly history/inflation, change aggregation/request in `:228-325` and external Space code/training, which is not in this repo.

## 8. DATA STORAGE

- [FOUND IN CODE] Firebase config/project values are in `firebaseConfig.js:8-16` (credentials intentionally not repeated). Native Auth persistence uses AsyncStorage (`:20-31`); no explicit app storage keys found.
- [FOUND IN CODE] Firestore `users/{uid}` fields: username, usernameLower, email, conditions, profileCompleted, updatedAt, createdAt-on-create (`UserProfile.js:35-50`). Illustrative shape: `{username:"…", usernameLower:"…", email:"…", conditions:["normal"], profileCompleted:true, createdAt:<serverTimestamp>, updatedAt:<serverTimestamp>}`. [INFERRED] Ellipses are placeholders.
- [FOUND IN CODE] Firestore `grocery_recommendations/{auto-id}` fields listed in Section 7. Illustrative shape: `{userEmail:"…", userBudget:5000, familyMembers:3, dietCategory:"Normal", generatedItems:[…], apiStats:{…}, source:"ai-model", timestamp:<serverTimestamp>}` (`BudgetPlan.js:555-565`).
- [FOUND IN CODE] Realtime Database is initialized/exported (`firebaseConfig.js:33-36`) but no database `ref()` reads/writes found. Cart is module memory only (`cartSync.js:11-15,64-104`). Firestore rules are not present: access policy **NOT FOUND**.

## 9. DEPENDENCIES

[FOUND IN CODE] `mycode/package.json` runtime dependencies and declared versions:

| Dependency | Version | Dependency | Version |
|---|---|---|---|
| @babel/runtime | ^7.29.7 | @react-native-async-storage/async-storage | ^2.2.0 |
| @react-native-picker/picker | 2.11.4 | @react-navigation/drawer | ^7.6.0 |
| @react-navigation/native | ^7.5.1 | @react-navigation/native-stack | ^7.21.0 |
| @shopify/flash-list | 2.3.2 | expo | ~58.0.26 |
| expo-clipboard | ~58.0.4 | expo-linear-gradient | ~58.0.4 |
| expo-status-bar | ~58.0.5 | firebase | ^13.3.0 |
| react | 19.3.0 | react-dom | 19.3.0 |
| react-native | 0.88.1 | react-native-gesture-handler | ~3.3.0 |
| react-native-reanimated | 4.7.1 | react-native-safe-area-context | ~5.11.1 |
| react-native-screens | ~4.30.1 | react-native-web | ^0.21.2 |
| react-native-worklets | 0.13.0 | | |

- [FOUND IN CODE] Dev dependency is `babel-preset-expo ~58.0.0`; no requirements.txt found. No dependency is established as unsupported by Expo Go from this static inspection; native support should be checked against the exact installed SDK before adding modules.
- [FOUND IN CODE] Root `package.json` conflicts with app package: Expo `~58.0.25`, Firebase `^10.12.0`, Navigation Native `^6.1.18`; lacks several app dependencies and sets main `App.js`, while `mycode/package.json` uses `index.js`. Run/install from `mycode/`.

## 10. KNOWN PROBLEMS AND RISKS

- [FOUND IN CODE] Groq secret is hardcoded at `Recommendations.js:13` (not disclosed here); rotate and proxy from backend.
- [FOUND IN CODE] `ProfileSetup` is navigated to but not registered; `ProfileScreen` also unregistered (`App.js:54-63`; callers `SignupScreen.js:42`, `WelcomeScreen.js:33`). Likely onboarding blocker.
- [FOUND IN CODE] Imports use `./validators`, `./userProfile`, `./theme`, but filenames are `Validators.js`, `UserProfile.js`, `Theme.js` (e.g. `SignupScreen.js:5-11`, `WelcomeScreen.js:5,7`, `ProfileSetupScreen.js:4-5`). [INFERRED] Case-sensitive CI/build environments may fail.
- [FOUND IN CODE] Duplicate conflicting package/app manifests at workspace root and `mycode/` (Section 9).
- [FOUND IN CODE] Health protections are prompt text only (`Recommendations.js:34-35`). [INFERRED] Generated advice is not guaranteed clinically safe; the inspected UI has no emergency triage or citation mechanism.
- [FOUND IN CODE] Forecast submits one month; no inflation logic/training data in repo (`Forecast.js:301-315`). [INFERRED] Forecast quality and server behavior cannot be verified.
- [FOUND IN CODE] Price scraper is fixed article/regex, Peshawar-scoped, and runs only on screen mount (`BudgetPlan.js:32-161,429-437`).
- [FOUND IN CODE] Grocery API has no timeout (`BudgetPlan.js:348-409`); manual response parsing is format-sensitive (`:364-395,477-515`).
- [FOUND IN CODE] Cart budget cap depends on model-reported `totalCost` (`BudgetPlan.js:457-473`); [INFERRED] malformed/mismatched totals can affect add controls.
- [FOUND IN CODE] Cart is not persisted (`cartSync.js:11-15,64-104`). Firestore rules are **NOT FOUND**, so data isolation is unverified.
- [FOUND IN CODE] Forecast logs upload, prediction-start, and raw server responses (`Forecast.js:138,164,176`). [INFERRED] Logs may include user-derived budget data.
- [FOUND IN CODE] Dockerfile and index.html are assignment placeholders, not app server/deployment configuration.
- [FOUND IN CODE] Exact runtime cause for Normal underfill and reported Diabetic sugar is **NOT FOUND** from this source alone; remote Space source is unavailable. Local code has Normal target/extras and a sugar keyword ban as documented above.

## 11. IMPACT MAP FOR REQUESTED CHANGES

| Change | Files/functions implicated | Risk |
|---|---|---|
| a) Multi-select disease options; Normal exclusive | [FOUND IN CODE] `BudgetPlan.js:227-261,415-419,608-614`; profile conditions in `ProfileSetupScreen.js`, `UserProfile.js:14-20,35-46`, likely `ProfileScreen.js`. Existing profile keys differ from current grocery picker (Normal/Diabetic/Keto/Vegetarian). | Medium: align persisted schema, picker and filters. |
| b) Clinical food weighting; never unsafe items | [FOUND IN CODE] `BudgetPlan.js:178-343,477-550`; recipe nutrition JSON exists but grocery flow does not use it. HF Space source **NOT FOUND**. | High: clinical data/portion rules and post-model enforcement needed. |
| c) Remove total cost/budget-used; maximize suitable items within budget | [FOUND IN CODE] Stats parser/state/UI `BudgetPlan.js:423-425,477-515,548-553,619-626`; selection logic `:275-343`; cart guard `:449-475`. HF generator internals **NOT FOUND**. | Medium: distinguish list budget from cart purchases, preserve price accuracy. |
| d) Attock/Punjab live price API | [FOUND IN CODE] Resolver/scraper/cache/catalog `BudgetPlan.js:20-28,32-161,178-219,266-272,429-437`. No API configured. | Medium/High: source availability, units, location, freshness. |
| e) Start each item at qty 1; minus controls and same-screen cart/bill | [FOUND IN CODE] `BudgetPlan.js:421,465-475,631-675`; shared state `cartSync.js:36-104`; separate Shopping view `Shopping.js:77-103,127-195`. | Low/Medium: update initial state and ensure totals/guards agree. |
| f) Monthly lists only; monthly + inflation forecast; retrain | [FOUND IN CODE] Forecast tabs/UI `Forecast.js:225-226,374-424`; reads/aggregates `:228-288`; prediction `:294-325`. External model/training source **NOT FOUND**. | High: inflation policy/history required; retraining outside this repo. |

## QUESTIONS FOR THE OWNER

- [INFERRED] Does Firebase project `mycode-33f51` belong to you, and can its Firestore rules be reviewed?
- [FOUND IN CODE] Should grocery options match profile disease conditions (including Cardiac/High BP/Cholesterol) or current Keto/Vegetarian options?
- [FOUND IN CODE] Is observed sugar coming from the generated grocery list or from a recipe’s ingredients? The local grocery filter bans sugar words; recipes are not health-filtered.
- [FOUND IN CODE] Can you provide Hugging Face Space source/training artifacts? Model IDs and training process are **NOT FOUND** here.
- [INFERRED] Which official price API and unit should be used for Attock/Punjab?
- [INFERRED] What inflation rate/source and rule should drive next-month budgets?
