// Web/SSR renders the loading state in the document rather than a native splash.
export async function holdSplashScreen(): Promise<boolean> { return false; }
export async function dismissSplashScreen(): Promise<void> {}
