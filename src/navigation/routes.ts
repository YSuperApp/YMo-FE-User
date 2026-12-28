/** Public URLs stay stable across the native and web navigation shells. */
export const AppRoutes = {
  pickup: { name: 'pickup', href: '/pickup', label: 'Xác nhận điểm đón' },
  booking: { name: 'booking', href: '/booking', label: 'Xác nhận đặt xe' },
  home: { name: 'index', href: '/', label: 'Trang chủ' },
  history: { name: 'history', href: '/history', label: 'Chuyến đi' },
  schedule: { name: 'schedule', href: '/schedule', label: 'Đặt lịch' },
  wallet: { name: 'wallet', href: '/wallet', label: 'Ví YMo' },
  account: { name: 'account', href: '/account', label: 'Tài khoản' },
} as const;

/** One ordering for desktop navigation and the app/mobile tab bar. */
export const PrimaryNavigation = [
  { route: AppRoutes.home, icon: 'home', desktopLabel: 'Trang chủ' },
  { route: AppRoutes.schedule, icon: 'calendar', desktopLabel: 'Đặt lịch trước' },
  { route: AppRoutes.wallet, icon: 'wallet', desktopLabel: 'Ví & Thanh toán' },
  { route: AppRoutes.history, icon: 'car', desktopLabel: 'Chuyến đi' },
] as const;
