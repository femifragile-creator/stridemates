import { useState } from 'react';
import { View } from 'react-native';
import { AREAS, CITIES, areaById } from '../lib/areas';
import { Pill, Txt } from './ui';

// Neighbourhood picker. An area, never an address or a pin.
export function AreaPicker({ value, onChange, label = 'Your area' }: { value: string; onChange: (id: string) => void; label?: string }) {
  const [city, setCity] = useState(areaById(value)?.city ?? 'Ibadan');
  return (
    <View style={{ gap: 10 }}>
      <Txt variant="label">{label}</Txt>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {CITIES.map((c) => <Pill key={c} label={c} on={city === c} onPress={() => setCity(c)} />)}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {AREAS.filter((a) => a.city === city).map((a) => (
          <Pill key={a.id} label={a.name} on={value === a.id} onPress={() => onChange(a.id)} />
        ))}
      </View>
      <Txt variant="small">A neighbourhood, never an address. We don't track your location.</Txt>
    </View>
  );
}
