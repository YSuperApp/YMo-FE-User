import { Image } from 'expo-image';
import { Platform, View, useWindowDimensions } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

import { ThemedText } from '@/components/themed-text';
import { AppIcon } from '@/components/brand/app-icon';

import { RadioOption } from '@/components/brand/radio-option';

import { VehicleOptions } from '@/features/booking/booking-model';

import { styles } from './home.styles';

const vehicles = VehicleOptions;
const vehicleArtwork = [
  require('@/assets/booking/bike.png'),
  require('@/assets/booking/car4.png'),
  require('@/assets/booking/car7.png'),
];
export function HomeVehicleSelector({
  vehicle,
  setVehicle,
  compact,
}: {
  vehicle: number;
  setVehicle: (index: number) => void;
  compact: boolean;
}) {
  const theme = useTheme();
  const { width, fontScale } = useWindowDimensions();
  const vertical = width < 360 || (width < 600 && fontScale > 1.15);
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel="Loại xe"
      nativeID="ymo-vehicle-tabs"
      style={styles.vehicleTabs}
    >
      {vehicles.map((item, index) => (
        <RadioOption
          key={item.name}
          checked={vehicle === index}
          onSelect={() => setVehicle(index)}
          style={({ pressed }) => [
            styles.vehicleTab,
            {
              minHeight: vertical ? 72 : compact ? 52 : 58,
              backgroundColor:
                vehicle === index ? '#0755D9' : theme.backgroundElement,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <View
            testID="vehicle-choice-content"
            style={[
              styles.vehicleContent,
              { flexDirection: vertical ? 'column' : 'row' },
            ]}
          >
            {Platform.OS === 'web' ? (
              <Image source={vehicleArtwork[index]} style={{width:76,height:48}} contentFit="contain" accessibilityIgnoresInvertColors />
            ) : <AppIcon
              name={item.icon}
              color={vehicle === index ? '#FFFFFF' : theme.text}
              size={compact ? 19 : 30}
            />}
            <ThemedText
              style={{
                flexShrink: 1,
                fontSize: compact ? 13 : 18,
                fontWeight: '700',
                color: vehicle === index ? '#FFFFFF' : theme.text,
              }}
            >
              {item.name}
            </ThemedText>
          </View>
        </RadioOption>
      ))}
    </View>
  );
}
