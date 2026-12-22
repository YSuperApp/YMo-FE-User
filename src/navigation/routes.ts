/** Public URLs stay stable across the native and web navigation shells. */
export const AppRoutes = {
  home: { name: 'index', href: '/', label: 'Trang chủ' },
  services: { name: 'explore', href: '/explore', label: 'Dịch vụ' },
} as const;
