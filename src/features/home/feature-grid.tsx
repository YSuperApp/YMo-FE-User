import { View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { useLayoutMode } from '@/hooks/use-layout-mode';
import { ThemedText } from '@/components/themed-text';
import { AppIcon, type AppIconName } from '@/components/brand/app-icon';

import { styles } from './home.styles';

const benefits: {
  title: string;
  detail: string;
  icon: AppIconName;
  color: string;
}[] = [
  {
    title: 'An toàn',
    detail: 'Tài xế được xác thực, chuyến đi được giám sát',
    icon: 'shield',
    color: '#0065F5',
  },
  {
    title: 'Tiết kiệm',
    detail: 'Giá cước rõ ràng, nhiều ưu đãi hấp dẫn',
    icon: 'coins',
    color: '#E88700',
  },
  {
    title: 'Nhanh chóng',
    detail: 'Kết nối tài xế gần nhất, đón bạn trong vài phút',
    icon: 'bolt',
    color: '#0065F5',
  },
  {
    title: 'Trợ giúp',
    detail: 'Xem hướng dẫn và gửi phản hồi tại mục Tài khoản',
    icon: 'support',
    color: '#0065F5',
  },
];

export function FeatureGrid() {
  const theme = useTheme();
  const { wide } = useLayoutMode();
  return (
    <View nativeID="ymo-home-benefits" style={styles.benefitsSection}>
      <ThemedText
        accessibilityRole="header"
        aria-level={2}
        style={styles.sectionTitle}
      >
        Vì sao chọn YMo?
      </ThemedText>
      <View nativeID="ymo-benefit-grid" style={styles.benefits}>
        {benefits.map((item) => (
          <View
            key={item.title}
            style={[
              styles.benefit,
              {
                width: wide ? '23.8%' : '48%',
                flexGrow: 1,
                flexBasis: wide ? '23.8%' : '46%',
                minWidth: 0,
                backgroundColor: theme.surface,
                borderColor: theme.border,
              },
            ]}
          >
            <View style={styles.featureIcon}>
              <AppIcon
                name={item.icon}
                outline
                size={wide ? 40 : 36}
                color={item.color}
              />
            </View>
            <View style={styles.benefitCopy}>
              <ThemedText style={styles.benefitTitle}>{item.title}</ThemedText>
              <ThemedText type="small">{item.detail}</ThemedText>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}
