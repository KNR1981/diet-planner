/** Phone version of components/BrandPicks.tsx: what to buy for this dish. */
import { View } from "react-native";
import { BRANDS_CHECKED, brandFacts, type BrandGuide, type BrandPick } from "@shared/brands";
import { Card, T } from "./ui/kit";
import { font, useTheme } from "./ui/theme";

export function BrandPicks({ guide }: { guide: BrandGuide }) {
  const t = useTheme();
  return (
    <Card style={{ marginTop: 12, gap: 12 }}>
      <View style={{ gap: 4 }}>
        <T kind="h2">{guide.title}</T>
        <T kind="small">{guide.advice}</T>
      </View>
      <List title="Plain oats, for this recipe" items={guide.plain} />
      {guide.protein.length ? (
        <View style={{ gap: 6 }}>
          <List title="High-protein oats" items={guide.protein} />
          <T kind="small">{guide.proteinNote}</T>
        </View>
      ) : null}
      <View style={{ backgroundColor: t.card, borderRadius: 16, padding: 12 }}>
        <T kind="small" color={t.ink}>{guide.limit}</T>
      </View>
      <T kind="small">Figures are per 100 g, checked {BRANDS_CHECKED}. Labels change, so check the pack. No brand pays to be listed here.</T>
    </Card>
  );
}

function List({ title, items }: { title: string; items: BrandPick[] }) {
  const t = useTheme();
  return (
    <View>
      <T kind="h3">{title}</T>
      {items.map((b, i) => (
        <View key={b.brand + b.product} style={{ paddingVertical: 9, borderTopWidth: i ? 1 : 0, borderTopColor: t.line }}>
          <T><T style={{ fontFamily: font.textBold }}>{b.brand}</T> {b.product}</T>
          <T kind="small">{brandFacts(b)}. {b.note}.</T>
        </View>
      ))}
    </View>
  );
}