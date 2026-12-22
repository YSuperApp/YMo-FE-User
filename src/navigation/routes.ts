/** Public URLs stay stable across the native and web navigation shells. */
export const AppRoutes = {
  booking: { name: 'booking', href: '/booking', label: 'Xác nhận đặt xe' },
  home: { name: 'index', href: '/', label: 'Trang chủ' },
  services: { name: 'explore', href: '/explore', label: 'Dịch vụ' },
  history: { name: 'history', href: '/history', label: 'Lịch sử' },
  schedule: { name: 'schedule', href: '/schedule', label: 'Đặt lịch' },
  wallet: { name: 'wallet', href: '/wallet', label: 'Ví YMo' },
  account: { name: 'account', href: '/account', label: 'Tài khoản' },
} as const;

/** One ordering for desktop navigation and the app/mobile tab bar. */
export const PrimaryNavigation = [
  { route: AppRoutes.home, icon: 'home', desktopLabel: 'Trang chủ' },
  { route: AppRoutes.schedule, icon: 'calendar', desktopLabel: 'Đặt lịch trước' },
  { route: AppRoutes.wallet, icon: 'wallet', desktopLabel: 'Ví & Thanh toán' },
  { route: AppRoutes.history, icon: 'history', desktopLabel: 'Lịch sử chuyến' },
] as const;
