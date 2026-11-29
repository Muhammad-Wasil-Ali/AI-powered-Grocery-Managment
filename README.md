# MyCode Expo App

This is an Expo app. Run commands from the `mycode` folder.

```powershell
npm install
npx expo start
```

Use the Expo terminal menu to open the app, or start a platform directly:

```powershell
npx expo start --android
npx expo start --ios
npx expo start --web
```

`npm install` installs the dependencies listed in `package.json` and updates `package-lock.json` if needed. `npm ci` installs exactly what is already recorded in `package-lock.json`; it is useful for clean, repeatable installs (such as CI) and replaces the existing `node_modules` folder. For normal setup or development, use `npm install`.
