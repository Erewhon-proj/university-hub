/** Where the tests find the two servers that `playwright.config.ts` starts. */

// 8081 is the development server of Expo: another port keeps the tests away from it.
export const appPort = 8082;
export const appURL = `http://localhost:${appPort}`;

// The address the app uses when the user has not written another one.
export const backendPort = 8000;
export const backendURL = `http://localhost:${backendPort}`;
