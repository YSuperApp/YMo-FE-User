// Metro selects this adapter on iOS/Android; web never imports the native module.
export {
  preventAutoHideAsync as holdSplashScreen,
  hideAsync as dismissSplashScreen,
} from 'expo-splash-screen';
