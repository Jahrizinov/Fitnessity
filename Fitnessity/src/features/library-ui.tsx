import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Button, C, Icon, s, type IconName } from '@/components/fitnessity/ui';
import { useLanguage } from '@/state/language';

export function CategoryTile({
  title,
  description,
  count,
  icon,
  onPress,
}: {
  title: string;
  description: string;
  count: number;
  icon: IconName;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${count}, ${description}`}
      onPress={onPress}
      style={({ pressed }) => [styles.tile, pressed && s.pressed]}
    >
      <View style={[s.row, { justifyContent: 'space-between' }]}>
        <View style={styles.symbol}>
          <Icon name={icon} color={C.lime} size={22} />
        </View>
        <Text style={styles.count}>{count}</Text>
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={[s.small, { fontSize: 11 }]}>{description}</Text>
    </Pressable>
  );
}
export function LibraryPagination({
  page,
  total,
  onChange,
}: {
  page: number;
  total: number;
  onChange: (page: number) => void;
}) {
  const { t } = useLanguage();
  const pages = Math.max(1, Math.ceil(total / 6));
  if (pages <= 1) return null;
  return (
    <View
      style={[s.row, { justifyContent: 'space-between', paddingVertical: 4 }]}
    >
      <Button
        soft
        disabled={page === 0}
        onPress={() => onChange(page - 1)}
        accessibilityLabel={t('Vorige pagina', 'Previous page')}
      >
        ←
      </Button>
      <Text accessibilityLiveRegion="polite" style={s.small}>
        {t('Pagina', 'Page')} {page + 1} / {pages}
      </Text>
      <Button
        soft
        disabled={page >= pages - 1}
        onPress={() => onChange(page + 1)}
        accessibilityLabel={t('Volgende pagina', 'Next page')}
      >
        →
      </Button>
    </View>
  );
}
const styles = StyleSheet.create({
  tile: {
    flexBasis: '47%',
    flexGrow: 1,
    minWidth: 135,
    backgroundColor: '#1b241e',
    borderWidth: 1,
    borderColor: '#374a3a',
    borderRadius: 16,
    padding: 15,
    gap: 5,
  },
  symbol: {
    width: 35,
    height: 35,
    borderRadius: 10,
    backgroundColor: '#c3ff4d10',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 5,
  },
  title: { color: C.text, fontSize: 17, fontWeight: '800' },
  count: { color: '#c3d4bc', fontSize: 21, fontWeight: '700' },
});
