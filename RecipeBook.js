import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Modal,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FlashList } from '@shopify/flash-list';

import allRecipesData from './assets/data/all_recipes_data.json';

const OLIVE_GREEN = '#556B2F';

// text ko lowercase + trim karta hai taake match asaan ho
const norm = (s) => String(s ?? '').toLowerCase().trim();

// ---------- Recipe Card (component ke bahar, taake remount na ho) ----------
const RecipeCard = ({ item, onPress }) => (
  <TouchableOpacity
    activeOpacity={0.9}
    onPress={() => onPress(item)}
    style={styles.card}
  >
    <View style={styles.cardContent}>
      <Text style={styles.catLabel}>
        {item.cuisine} • {item.category}
      </Text>
      <Text style={styles.recipeTitle}>{item.recipe_name}</Text>
      <View style={styles.badgeRow}>
        <Text style={styles.miniDetail}>⏱️ {item.total_time_minutes}m</Text>
        <Text style={styles.miniDetail}>🔥 {item.spice_level}</Text>
        <Text style={styles.miniDetail}>👥 Serves {item.servings}</Text>
      </View>
      <View style={styles.quickNutri}>
        <Text style={styles.quickNutriText}>{item.calories_per_serving} kcal</Text>
      </View>
    </View>
  </TouchableOpacity>
);

const NutriBox = ({ label, val, unit }) => (
  <View style={styles.nutriBox}>
    <Text style={styles.nutriVal}>
      {val ?? '-'}
      {val !== undefined && val !== null ? unit : ''}
    </Text>
    <Text style={styles.nutriLabel}>{label}</Text>
  </View>
);

// ---------- Main Screen ----------
export default function RecipeBook() {
  const [search, setSearch] = useState('');
  const [activeCat, setActiveCat] = useState('All');
  const [selectedRecipe, setSelectedRecipe] = useState(null);

  // categories JSON se khud ban jati hain, to naam mismatch ka masla nahi
  const categories = useMemo(() => {
    const set = new Set(
      allRecipesData.map((r) => (r.category ? String(r.category).trim() : null)).filter(Boolean)
    );
    return ['All', ...Array.from(set)];
  }, []);

  const filteredData = useMemo(() => {
    const q = norm(search);
    return allRecipesData.filter((item) => {
      const catOk = activeCat === 'All' || norm(item.category) === norm(activeCat);
      const searchOk =
        !q || norm(item.recipe_name).includes(q) || norm(item.cuisine).includes(q);
      return catOk && searchOk;
    });
  }, [search, activeCat]);

  const nutrition = selectedRecipe?.nutrition || {};
  const ingredients = selectedRecipe?.ingredients || [];
  const steps = selectedRecipe?.steps || [];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.header}>
        <Text style={styles.brand}>RECIPE BOOK</Text>
        <Text style={styles.subBrand}>Exploring {allRecipesData.length} Halal Recipes</Text>

        <TextInput
          placeholder={`Search from ${allRecipesData.length} dishes...`}
          style={styles.searchBar}
          value={search}
          onChangeText={setSearch}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={styles.catList}
        >
          {categories.map((cat) => (
            <TouchableOpacity
              key={cat}
              onPress={() => setActiveCat(cat)}
              style={[
                styles.catBtn,
                activeCat === cat
                  ? { backgroundColor: OLIVE_GREEN }
                  : { backgroundColor: '#F2F2F2' },
              ]}
            >
              <Text
                style={[
                  styles.catBtnText,
                  activeCat === cat ? { color: '#FFF' } : { color: '#666' },
                ]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <View style={{ flex: 1, paddingHorizontal: 15 }}>
        <FlashList
          data={filteredData}
          renderItem={({ item }) => <RecipeCard item={item} onPress={setSelectedRecipe} />}
          estimatedItemSize={150}
          keyExtractor={(item, index) => String(item.recipe_id ?? index)}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <Text style={{ textAlign: 'center', marginTop: 40, color: '#999' }}>
              Koi recipe nahi mili
            </Text>
          }
        />
      </View>

      <Modal
        visible={!!selectedRecipe}
        animationType="slide"
        onRequestClose={() => setSelectedRecipe(null)}
      >
        {selectedRecipe && (
          <SafeAreaView style={{ flex: 1, backgroundColor: '#FFF' }}>
            <ScrollView>
              <TouchableOpacity onPress={() => setSelectedRecipe(null)} style={styles.backBtn}>
                <Text style={styles.backBtnText}>← Close Recipe</Text>
              </TouchableOpacity>

              <View style={styles.modalBody}>
                <Text style={styles.modalCat}>{selectedRecipe.cuisine} Special</Text>
                <Text style={styles.modalTitle}>{selectedRecipe.recipe_name}</Text>

                <Text style={styles.sectionTitle}>Nutrition (Per Serving)</Text>
                <View style={styles.nutritionGrid}>
                  <NutriBox label="Calories" val={nutrition.calories} unit="kcal" />
                  <NutriBox label="Protein" val={nutrition.protein_g} unit="g" />
                  <NutriBox label="Carbs" val={nutrition.carbohydrates_g} unit="g" />
                  <NutriBox label="Fats" val={nutrition.fat_g} unit="g" />
                </View>

                <Text style={styles.sectionTitle}>Ingredients</Text>
                <View style={styles.listContainer}>
                  {ingredients.map((ing, i) => (
                    <Text key={i} style={styles.listItem}>
                      • {ing.quantity} {ing.ingredient_name}
                    </Text>
                  ))}
                </View>

                <Text style={styles.sectionTitle}>Cooking Steps</Text>
                <View style={styles.listContainer}>
                  {steps.map((s, i) => (
                    <View key={i} style={styles.stepRow}>
                      <Text style={styles.stepNum}>{s.step_number ?? i + 1}.</Text>
                      <Text style={styles.stepText}>
                        {s.step_description}
                        {s.estimated_time_minutes ? ` (${s.estimated_time_minutes} min)` : ''}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            </ScrollView>
          </SafeAreaView>
        )}
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { padding: 20, backgroundColor: '#FFF' },
  brand: { fontSize: 36, fontWeight: '900', color: OLIVE_GREEN },
  subBrand: { color: '#AAA', fontSize: 14, marginTop: -5 },
  searchBar: {
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    padding: 15,
    marginTop: 15,
    fontSize: 16,
  },
  catList: { marginTop: 15, flexGrow: 0 },
  catBtn: { paddingHorizontal: 20, paddingVertical: 8, borderRadius: 10, marginRight: 10 },
  catBtnText: { fontWeight: 'bold' },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    marginBottom: 15,
    padding: 20,
    borderWidth: 1,
    borderColor: '#EEE',
    elevation: 2,
  },
  cardContent: { flex: 1 },
  catLabel: {
    color: OLIVE_GREEN,
    fontSize: 12,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  recipeTitle: { fontSize: 20, fontWeight: 'bold', marginTop: 5 },
  badgeRow: { flexDirection: 'row', marginTop: 10 },
  miniDetail: { marginRight: 15, color: '#777', fontSize: 12 },
  quickNutri: {
    position: 'absolute',
    right: 0,
    top: 0,
    backgroundColor: '#F0F4E8',
    padding: 5,
    borderRadius: 5,
  },
  quickNutriText: { color: OLIVE_GREEN, fontWeight: 'bold', fontSize: 10 },
  modalBody: { padding: 25 },
  modalCat: { color: OLIVE_GREEN, fontWeight: 'bold', textTransform: 'uppercase' },
  modalTitle: { fontSize: 32, fontWeight: 'bold', marginTop: 5 },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginTop: 30,
    color: OLIVE_GREEN,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },
  nutritionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 15,
  },
  nutriBox: {
    backgroundColor: '#F9F9F9',
    width: '23%',
    padding: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  nutriVal: { fontWeight: 'bold', color: '#333' },
  nutriLabel: { fontSize: 10, color: '#999' },
  listContainer: { marginTop: 15 },
  listItem: { fontSize: 16, marginBottom: 10, color: '#444' },
  stepRow: { flexDirection: 'row', marginBottom: 15 },
  stepNum: { color: OLIVE_GREEN, fontWeight: 'bold', width: 25 },
  stepText: { flex: 1, color: '#444', fontSize: 16 },
  backBtn: { padding: 20 },
  backBtnText: { color: OLIVE_GREEN, fontWeight: 'bold', fontSize: 16 },
});