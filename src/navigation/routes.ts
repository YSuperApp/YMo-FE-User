/** Public URLs stay stable across the native and web navigation shells. */
export const AppRoutes = {
  pickup: { name: 'pickup', href: '/pickup', label: 'Xác nhận điểm đón' },
  booking: { name: 'booking', href: '/booking', label: 'Đặt xe' },
  home: { name: 'index', href: '/', label: 'Trang chủ' },
  history: { name: 'history', href: '/history', label: 'Chuyến đi' },
  schedule: { name: 'schedule', href: '/schedule', label: 'Đặt lịch' },
  account: { name: 'account', href: '/account', label: 'Tài khoản' },
  legacyWallet: { name: 'wallet', href: '/wallet', label: 'Lịch sử chuyến đi' },
  notifications: { name: 'notifications', href: '/notifications', label: 'Thông báo' },
} as const;

/** One ordering for desktop navigation and the app/mobile tab bar. */
export const PrimaryNavigation = [
  { route: AppRoutes.home, icon: 'home', desktopLabel: 'Trang chủ' },
  { route: AppRoutes.schedule, icon: 'calendar', desktopLabel: 'Đặt lịch trước' },
  { route: AppRoutes.history, icon: 'car', desktopLabel: 'Chuyến đi' },
] as const;
