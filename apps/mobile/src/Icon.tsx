import { ICONS, type IconName } from '@termbox/core/icons'
import Svg, { Path } from 'react-native-svg'

export function Icon({ name, size = 20, color, width = 2 }: { name: IconName; size?: number; color: string; width?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={width}
      strokeLinecap="round" strokeLinejoin="round" accessible={false}>
      {ICONS[name].map(d => <Path key={d} d={d} />)}
    </Svg>
  )
}
