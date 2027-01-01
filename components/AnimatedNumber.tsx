import { Host } from '@expo/ui';
import { Text } from '@expo/ui/swift-ui';
import {
  Animation,
  animation,
  contentTransition,
  frame,
  font,
  lineLimit,
  minimumScaleFactor,
  monospacedDigit,
  foregroundStyle,
} from '@expo/ui/swift-ui/modifiers';
import { useEffect, useRef } from 'react';
import { Platform, StyleProp, StyleSheet, Text as RNText, View, ViewStyle } from 'react-native';
import { useTheme } from '@/hooks/useTheme';

type AnimatedNumberProps = {
  value: number | string;
  size?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
  frameAlignment?: 'leading' | 'center';
  /** Shrink a single line to fit a constrained width. */
  adjustsFontSizeToFit?: boolean;
  /** Size to the text when it sits next to an inline label. */
  inline?: boolean;
  /** Use SF Pro Rounded on iOS. Defaults to true for large display sizes (32 pt and up). */
  rounded?: boolean;
};

export function AnimatedNumber({
  value,
  size = 84,
  color,
  style,
  frameAlignment = 'center',
  adjustsFontSizeToFit = false,
  inline = false,
  rounded = size >= 32,
}: AnimatedNumberProps) {
  const C = useTheme();
  const textColor = color ?? C.text;

  const numValue = typeof value === 'string' ? parseFloat(value) || 0 : (typeof value === 'number' && !isNaN(value) ? value : 0);
  const previousValue = useRef(numValue);
  const countsDown = numValue < previousValue.current;
  const formattedValue = numValue.toLocaleString('en-US');
  const isIOS = Platform.OS === 'ios';
  const lineHeight = Math.ceil(size * 1.2);

  useEffect(() => {
    previousValue.current = numValue;
  }, [numValue]);

  const modifiers: any[] = [
    font(rounded ? { size, weight: 'bold', design: 'rounded' } : { size, weight: 'bold' }),
    contentTransition('numericText', { countsDown }),
    animation(Animation.spring(), numValue),
    monospacedDigit(),
    foregroundStyle(textColor),
    ...(adjustsFontSizeToFit ? [lineLimit(1), minimumScaleFactor(0.1)] : []),
  ];

  if (isIOS && inline) {
    // Measure the actual SwiftUI digits so they fit next to the label.
    // Reserve a line before the native measurement arrives.
    return (
      <Host
        matchContents
        style={[{ minHeight: lineHeight }, style]}
        ignoreSafeArea="all"
        pointerEvents="none"
      >
        <Text modifiers={modifiers}>{formattedValue}</Text>
      </Host>
    );
  }

  return (
    <View style={[{ minWidth: inline || adjustsFontSizeToFit ? 0 : size * 3 }, style]}>
      {/* Reserve the footprint in Yoga's first pass; SwiftUI measures asynchronously. */}
      <RNText
        accessible={!isIOS}
        accessibilityElementsHidden={isIOS}
        importantForAccessibility={isIOS ? 'no-hide-descendants' : 'auto'}
        allowFontScaling={false}
        adjustsFontSizeToFit={!isIOS && adjustsFontSizeToFit}
        numberOfLines={1}
        style={{
          fontSize: size,
          lineHeight,
          fontWeight: '700',
          fontVariant: ['tabular-nums'],
          color: textColor,
          textAlign: frameAlignment === 'leading' ? 'left' : 'center',
          opacity: isIOS ? 0 : 1,
        }}
      >
        {formattedValue}
      </RNText>
      {isIOS && (
        <Host style={StyleSheet.absoluteFill} ignoreSafeArea="all" pointerEvents="none">
          <Text modifiers={[...modifiers, frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: frameAlignment })]}>
            {formattedValue}
          </Text>
        </Host>
      )}
    </View>
  );
}
