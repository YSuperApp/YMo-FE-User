import { useState } from 'react';
import { Image } from 'expo-image';

import { Platform, Pressable, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { AppIcon } from '@/components/brand/app-icon';
import { DetailModal } from '@/components/brand/detail-modal';

import { RadioOption } from '@/components/brand/radio-option';

import { styles } from './home.styles';

const promotions = [
  {
    title: 'Ưu đãi cho chuyến đi đầu tiên',
    badge: 'Giảm đến 50%',
    detail: 'Dành cho người dùng mới',
  },
  {
    title: 'Di chuyển an tâm mỗi ngày',
    badge: 'YMo đồng hành',
    detail: 'Chọn hành trình phù hợp với bạn',
  },
  {
    title: 'Đi một mình hay cùng cả nhóm?',
    badge: 'Luôn có lựa chọn',
    detail: 'Xe máy, ô tô 4 chỗ và 7 chỗ',
  },
];
export function PromotionCarousel({ compact }: { compact: boolean }) {
  const [promotion, setPromotion] = useState(0);
  const [offer, setOffer] = useState(false);
  const currentPromotion = Platform.OS === 'web' && promotion === 0
    ? { ...promotions[0], badge: 'Đang cập nhật', detail: 'Chưa áp dụng trong DEV' }
    : promotions[promotion];
  return (
    <>
      {' '}
      <View
        nativeID="ymo-promotions"
        style={[styles.promotionSection, { marginTop: 20 }]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={currentPromotion.title + '. Xem thông tin'}
          onPress={() => setOffer(true)}
          style={[styles.promotion, { minHeight: compact ? 210 : 180 }]}
        >
          <Image
            nativeID="ymo-promotion-art"
            source={require('@/assets/home/promotion-vehicles.png')}
            style={[
              styles.promotionArt,
              compact && { width: '55%', height: 95, right: 6 },
            ]}
            contentFit="contain"
            contentPosition="right bottom"
          />
          <View
            nativeID="ymo-promotion-copy"
            style={[
              styles.promotionCopy,
              {
                padding: compact ? 16 : 24,
                paddingBottom: compact ? 100 : 24,
                maxWidth: compact ? '100%' : '60%',
              },
            ]}
          >
            <ThemedText
              accessibilityRole="header"
              aria-level={2}
              style={[
                styles.promotionTitle,
                { fontSize: compact ? 18 : 29, lineHeight: compact ? 26 : 38 },
              ]}
            >
              {currentPromotion.title}
            </ThemedText>
            <View style={styles.promotionBottom}>
              <View
                style={[
                  styles.promotionBadge,
                  { paddingHorizontal: compact ? 14 : 24 },
                ]}
              >
                <ThemedText
                  style={[
                    styles.promotionBadgeText,
                    { fontSize: compact ? 17 : 24 },
                  ]}
                >
                  {currentPromotion.badge}
                </ThemedText>
              </View>
              {!compact && (
                <ThemedText style={styles.promotionDetail}>
                  {currentPromotion.detail}
                </ThemedText>
              )}
            </View>
          </View>
        </Pressable>
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel="Banner nổi bật"
          style={styles.dots}
        >
          {promotions.map((item, index) => (
            <RadioOption
              key={item.title}
              accessibilityLabel={item.title}
              checked={promotion === index}
              onSelect={() => setPromotion(index)}
              style={styles.dotTarget}
            >
              <View
                style={[
                  styles.dot,
                  {
                    backgroundColor:
                      promotion === index ? '#0065F5' : '#C4D7EF',
                  },
                ]}
              />
            </RadioOption>
          ))}
        </View>
      </View>{' '}
      <DetailModal
        visible={offer}
        title={currentPromotion.title}
        onClose={() => setOffer(false)}
      >
        <AppIcon name="ticket" size={44} color="#E88700" />
        <ThemedText>
          Thông tin và điều kiện áp dụng ưu đãi sẽ được cập nhật khi dịch vụ đặt
          xe ra mắt.
        </ThemedText>
      </DetailModal>
    </>
  );
}
