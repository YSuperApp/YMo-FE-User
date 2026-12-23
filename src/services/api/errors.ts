export type ApiErrorKind = 'configuration' | 'http' | 'network' | 'timeout' | 'cancelled' | 'invalid-response';
const messages: Record<ApiErrorKind, string> = {
  configuration: 'Kết nối dịch vụ chưa được cấu hình hợp lệ.',
  http: 'Không thể hoàn tất yêu cầu. Vui lòng thử lại sau.',
  network: 'Không thể kết nối dịch vụ. Vui lòng kiểm tra kết nối mạng.',
  timeout: 'Dịch vụ phản hồi quá lâu. Vui lòng thử lại.',
  cancelled: 'Yêu cầu đã được dừng.',
  'invalid-response': 'Dữ liệu dịch vụ trả về chưa hợp lệ.',
};
export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status?: number;
  constructor(kind: ApiErrorKind, status?: number) {
    super(status === 401 ? 'Phiên làm việc đã hết hạn hoặc chưa đăng nhập.' : status === 403 ? 'Bạn chưa có quyền thực hiện yêu cầu này.' : messages[kind]);
    this.name = 'ApiError'; this.kind = kind; this.status = status;
  }
}
