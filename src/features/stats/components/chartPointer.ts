import type { GestureResponderEvent } from 'react-native';

export function chartPointer({ nativeEvent }: GestureResponderEvent) {
  // Web Pressable may forward a DOM click rather than a normalized responder event.
  return {
    x:
      'offsetX' in nativeEvent && typeof nativeEvent.offsetX === 'number'
        ? nativeEvent.offsetX
        : nativeEvent.locationX,
    y:
      'offsetY' in nativeEvent && typeof nativeEvent.offsetY === 'number'
        ? nativeEvent.offsetY
        : nativeEvent.locationY,
  };
}
