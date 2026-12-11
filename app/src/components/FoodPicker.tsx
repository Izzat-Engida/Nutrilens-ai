import React, { useEffect, useMemo, useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Search, X } from "lucide-react-native";
import { useGetMealsQuery } from "@/store/meals/mealsApi";
import { daysAgo, isoDate } from "@/store/utils/dates";
import { findFood, rememberFood, searchFoods, type FoodEntry } from "@/store/utils/foodNutrition";
import { toFoodEntry, useSearchFoodsQuery } from "@/store/foods/foodsApi";
import { fonts, useTheme, useThemedStyles, type ThemeColors } from '@/theme'

type FoodPickerProps = {
  visible: boolean;
  title: string;
  onClose: () => void;
  onPick: (name: string) => void;
};

const MAX_RECENT = 8;

/** Most frequently logged food names over the last two weeks. */
export const useRecentFoods = (enabled = true) => {
  const { data: meals = [] } = useGetMealsQuery({ from: daysAgo(14), to: isoDate() }, { skip: !enabled });
  return useMemo(() => {
    const counts = new Map<string, number>();
    meals.forEach((meal) =>
      meal.items.forEach((item) => {
        const name = item.food_name?.trim();
        if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
      }),
    );
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, MAX_RECENT)
      .map(([name]) => name);
  }, [meals]);
};

const servingLine = (food: FoodEntry) =>
  `≈ ${Math.round((food.calories * food.servingGrams) / 100)} kcal per serving (${food.servingGrams} g)`;

const FoodPicker = ({ visible, title, onClose, onPick }: FoodPickerProps) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [query, setQuery] = useState("");
  const recent = useRecentFoods(visible);
  const trimmed = query.trim();
  // Ask the server once typing pauses; the built-in list answers meanwhile and when offline.
  const [debounced, setDebounced] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(trimmed), 250);
    return () => clearTimeout(timer);
  }, [trimmed]);
  const server = useSearchFoodsQuery({ q: debounced, limit: 30 }, { skip: !visible });
  const local = useMemo(() => searchFoods(trimmed, 30), [trimmed]);
  const serverFoods = server.data;
  const fresh = Boolean(serverFoods) && !server.isError && debounced === trimmed;
  const results = useMemo(() => (fresh && serverFoods ? serverFoods.map(toFoodEntry) : local), [fresh, serverFoods, local]);
  const showCustom =
    trimmed.length > 1 && !findFood(trimmed) && !results.some((food) => food.name.toLowerCase() === trimmed.toLowerCase());

  const pick = (name: string, food?: FoodEntry) => {
    // A food from the server: remember it so its nutrition is known wherever it's used.
    if (food && !findFood(food.name)) rememberFood(food);
    onPick(name);
    setQuery("");
  };

  const close = () => {
    setQuery("");
    onClose();
  };

  return (
    <Modal animationType="slide" onRequestClose={close} visible={visible}>
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <View style={styles.topBar}>
            <Text style={styles.title}>{title}</Text>
            <Pressable accessibilityLabel="Close" accessibilityRole="button" onPress={close} style={styles.closeButton}>
              <X size={22} color={colors.onSurface} />
            </Pressable>
          </View>

          <View style={styles.searchBox}>
            <Search size={18} color={colors.onSurfaceVariant} />
            <TextInput
              autoFocus
              accessibilityLabel="Search foods"
              autoCorrect={false}
              onChangeText={setQuery}
              placeholder="Search, e.g. shiro, tibs, rice"
              placeholderTextColor={colors.placeholder}
              returnKeyType="search"
              style={styles.searchInput}
              value={query}
            />
          </View>

          <FlatList
            data={results}
            keyboardShouldPersistTaps="handled"
            keyExtractor={(item) => item.name}
            contentContainerStyle={styles.listContent}
            ListHeaderComponent={
              <View>
                {showCustom && (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => pick(trimmed)}
                    style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
                  >
                    <Text style={styles.rowName}>Use “{trimmed}”</Text>
                    <Text style={styles.rowMeta}>Not in our list yet, so calories will be a rough average</Text>
                  </Pressable>
                )}
                {!trimmed && recent.length > 0 && (
                  <View style={styles.recentBlock}>
                    <Text style={styles.sectionLabel}>You logged recently</Text>
                    <View style={styles.chipRow}>
                      {recent.map((name) => (
                        <Pressable
                          key={name}
                          accessibilityRole="button"
                          hitSlop={4}
                          onPress={() => pick(name)}
                          style={({ pressed }) => [styles.chip, pressed && styles.chipPressed]}
                        >
                          <Text style={styles.chipText}>{name}</Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                )}
                {!trimmed && <Text style={styles.sectionLabel}>Ethiopian dishes</Text>}
              </View>
            }
            ListEmptyComponent={
              trimmed ? (
                <Text style={styles.empty}>No matches in our list. Use the custom option above.</Text>
              ) : undefined
            }
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                onPress={() => pick(item.name, item)}
                style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
              >
                <Text style={styles.rowName}>{item.name}</Text>
                <Text style={styles.rowMeta}>{servingLine(item)}</Text>
              </Pressable>
            )}
          />
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
};

export default FoodPicker;

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { backgroundColor: colors.surface, flex: 1 },
  fill: { flex: 1 },
  topBar: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingLeft: 20,
    paddingRight: 8,
    paddingVertical: 8,
  },
  title: { color: colors.onSurface, fontSize: 22, fontFamily: fonts.displayBold },
  closeButton: { alignItems: "center", height: 48, justifyContent: "center", width: 48 },
  searchBox: {
    alignItems: "center",
    backgroundColor: colors.surfaceVariant,
    borderRadius: 12,
    flexDirection: "row",
    gap: 10,
    height: 52,
    marginHorizontal: 20,
    paddingHorizontal: 14,
  },
  searchInput: { color: colors.onSurface, flex: 1, fontFamily: fonts.regular, fontSize: 16 },
  listContent: { paddingBottom: 32, paddingHorizontal: 20, paddingTop: 12 },
  sectionLabel: { color: colors.onSurfaceVariant, fontSize: 14, fontFamily: fonts.semibold, marginBottom: 8, marginTop: 12 },
  recentBlock: { marginBottom: 8 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    borderColor: colors.outline,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 40,
    paddingHorizontal: 14,
  },
  chipPressed: { backgroundColor: colors.primaryContainer, borderColor: colors.primary },
  chipText: { color: colors.onSurface, fontSize: 14, fontFamily: fonts.semibold },
  row: {
    borderBottomColor: colors.surfaceVariant,
    borderBottomWidth: 1,
    justifyContent: "center",
    minHeight: 60,
    paddingVertical: 10,
  },
  rowPressed: { backgroundColor: colors.surfaceVariant },
  rowName: { color: colors.onSurface, fontSize: 16, fontFamily: fonts.semibold },
  rowMeta: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 13, marginTop: 2 },
  empty: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 15, marginTop: 16 },
});
