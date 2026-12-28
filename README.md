# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **src/app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **example** directory and create a blank **src/app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.

## Verified web baseline and Vercel hosting

Use Node.js 24 or newer. On Windows PowerShell, use npm.cmd/npx.cmd if execution policy blocks npm.ps1.

Run npm ci, npm run lint, npm run typecheck, npm run build:web, then npm run test:web. The hosting smoke tests require the exported dist directory and exercise the actual Vercel SSR handler on a temporary local port.

The app keeps Expo SDK 58 server rendering. vercel.json runs the web export, serves dist/client assets and packages dist/server with api/index.ts using the Expo Vercel adapter. This function hosts the frontend; business APIs remain in YMo-BE. Do not publish only client assets or change web.output to work around a hosting error.

These checks prove local behavior. Confirm the deployed dev commit, root/deep-link refresh and FE-origin CORS separately before marking DEV verification complete.

See [universal foundation and native verification plan](docs/FOUNDATION.md) for toolchain, test-runner scope, Web/iOS/Android checks and native build prerequisites.

See [YMo design system](docs/DESIGN-SYSTEM.md) for brand tokens, shared states and responsive behavior.

See [universal navigation and platform adapters](docs/NAVIGATION.md) for route contracts, linking checks and native verification handoff.

See [API client and environment setup](docs/API-CLIENT.md) for request/error/retry/cache contracts and integration limits.

The proposed YMo Web 2.0 visual refresh and page-by-page acceptance plan are documented in [WEB-REDESIGN-2026-12-28.md](docs/WEB-REDESIGN-2026-12-28.md). The redesigned web layout preserves the original shared business flows and does not imply DEV deployment or production readiness.
