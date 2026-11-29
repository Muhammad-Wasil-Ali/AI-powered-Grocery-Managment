# Clinical food review

> Nutrition values are generic per-100 g estimates. New food composition and fallback prices marked `// VERIFY` and `// ESTIMATE` in `ClinicalData.js` need review. Thresholds remain draft and require qualified dietitian/doctor review.

## Draft thresholds used

| Condition | Block rules | Prefer rules | Source note |
|---|---|---|---|
| diabetic | addedSugar true; sugar_g_gt > 5; glycemic high | {"fiber_g_min":3,"glycemic":"low"} | User-supplied draft; ADA nutrition guidance (diabetes.org). |
| cholesterol | satFat_g_gt > 1.5; cholesterol_mg_gt > 100; transFat true | {"fiber_g_min":3} | User-supplied draft; AHA saturated-fat guidance (heart.org). |
| bp | sodium_mg_gt > 120; processed true | {"vegetableFruit":true,"potassiumRich":true,"lowFatDairy":true} | User-supplied draft; AHA sodium guidance (heart.org), WHO sodium guidance (who.int). |
| cardio | satFat_g_gt > 1.5; sodium_mg_gt > 120; transFat true; addedSugar true | {"fiber_g_min":3,"groups":["fish","legume","vegetable","fruit","nuts"]} | User-supplied draft; AHA dietary guidance (heart.org). |
| normal | none | {"nutrientDensity":true,"variety":true} | General nutrient density and food-group variety; no blocking thresholds. |

## Food data and rule outcomes

| food | group | sugar (g) | sodium (mg) | satFat (g) | cholesterol (mg) | fiber (g) | glycemic | diabetic | cholesterol | bp | cardio |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Beef (Boneless) | meat | 0 | 66 | 3.8 | 76 | 0 | low | Y | N | Y | N |
| Mutton | meat | 0 | 72 | 8.1 | 97 | 0 | low | Y | N | Y | N |
| Chicken | meat | 0 | 74 | 1 | 85 | 0 | low | Y | Y | Y | Y |
| Beef Mince | meat | 0 | 66 | 6.5 | 88 | 0 | low | Y | N | Y | N |
| Fresh Fish | fish | 0 | 56 | 0.9 | 55 | 0 | low | Y | Y | Y | Y |
| Butter | dairy | 0.1 | 11 | 51.4 | 215 | 0 | low | Y | N | Y | N |
| Desi Ghee | fat | 0 | 0 | 60 | 256 | 0 | low | Y | N | Y | N |
| Fresh Milk | dairy | 5.1 | 43 | 1.9 | 10 | 0 | low | N | N | Y | N |
| Farm Eggs | protein | 0.4 | 142 | 3.1 | 372 | 0 | low | Y | N | N | N |
| Cheddar Cheese | dairy | 0.5 | 621 | 19.4 | 105 | 0 | low | Y | N | N | N |
| Fresh Cream | dairy | 2.9 | 38 | 23 | 137 | 0 | low | Y | N | Y | N |
| Yogurt | dairy | 4.7 | 46 | 1.5 | 5 | 0 | low | Y | Y | Y | Y |
| Paneer | dairy | 2.7 | 368 | 18.1 | 71 | 0 | low | Y | N | N | N |
| Spinach | vegetable | 0.4 | 79 | 0.1 | 0 | 2.2 | low | Y | Y | Y | Y |
| Cauliflower | vegetable | 1.9 | 30 | 0.1 | 0 | 2 | low | Y | Y | Y | Y |
| Cucumber | vegetable | 1.7 | 2 | 0 | 0 | 0.5 | low | Y | Y | Y | Y |
| Capsicum | vegetable | 4.2 | 4 | 0 | 0 | 2.1 | low | Y | Y | Y | Y |
| Bottle Gourd | vegetable | 2.5 | 2 | 0 | 0 | 0.5 | low | Y | Y | Y | Y |
| Turnip | vegetable | 3.8 | 67 | 0 | 0 | 1.8 | low | Y | Y | Y | Y |
| Lemon | fruit | 2.5 | 2 | 0 | 0 | 2.8 | low | Y | Y | Y | Y |
| Green Chilli | vegetable | 5.3 | 7 | 0 | 0 | 1.5 | low | N | Y | Y | Y |
| Tomatoes | vegetable | 2.6 | 5 | 0 | 0 | 1.2 | low | Y | Y | Y | Y |
| Onions | vegetable | 4.2 | 4 | 0 | 0 | 1.7 | low | Y | Y | Y | Y |
| Potatoes | vegetable | 0.8 | 6 | 0 | 0 | 2.2 | high | N | Y | Y | Y |
| Green Peas | legume | 5.7 | 5 | 0.1 | 0 | 5.1 | low | N | Y | Y | Y |
| Almonds | nuts | 4.4 | 1 | 3.8 | 0 | 12.5 | low | Y | N | Y | N |
| Walnuts | nuts | 2.6 | 2 | 6.1 | 0 | 6.7 | low | Y | N | Y | N |
| Olive Oil | fat | 0 | 2 | 13.8 | 0 | 0 | low | Y | N | Y | N |
| Cooking Oil | fat | 0 | 0 | 15 | 0 | 0 | low | Y | N | N | N |
| Rice (Sela) | grain | 0.1 | 5 | 0.1 | 0 | 1.3 | high | N | Y | Y | Y |
| Wheat Flour | grain | 0.4 | 2 | 0.4 | 0 | 10.7 | medium | Y | Y | Y | Y |
| Sugar | sweetener | 99.8 | 1 | 0 | 0 | 0 | high | N | Y | N | N |
| Dal Masoor | legume | 2 | 6 | 0.2 | 0 | 10.7 | low | Y | Y | Y | Y |
| Dal Mash | legume | 1.6 | 38 | 0.5 | 0 | 18.3 | low | Y | Y | Y | Y |
| Chana Dal | legume | 10.7 | 24 | 0.6 | 0 | 12.2 | low | N | Y | Y | Y |
| Dal Chilka (Green) | legume | 6.6 | 15 | 0.3 | 0 | 16.3 | low | N | Y | Y | Y |
| Apples | fruit | 10.4 | 1 | 0 | 0 | 2.4 | low | N | Y | Y | Y |
| Bananas | fruit | 12.2 | 1 | 0.1 | 0 | 2.6 | medium | N | Y | Y | Y |
| Guava | fruit | 8.9 | 2 | 0.3 | 0 | 5.4 | low | N | Y | Y | Y |
| Grapes | fruit | 15.5 | 2 | 0.1 | 0 | 0.9 | medium | N | Y | Y | Y |
| Rolled Oats | grain | 0.9 | 2 | 1.2 | 0 | 10.6 | low | Y | Y | Y | Y |
| Barley | grain | 0.8 | 12 | 0.2 | 0 | 17.3 | low | Y | Y | Y | Y |
| Pearl Millet | grain | 1.6 | 5 | 1.2 | 0 | 8.5 | medium | Y | Y | Y | Y |
| Sorghum | grain | 2.5 | 2 | 0.5 | 0 | 6.7 | medium | Y | Y | Y | Y |
| Cornmeal | grain | 1.6 | 7 | 0.5 | 0 | 7.3 | medium | Y | Y | Y | Y |
| Brown Rice | grain | 0.9 | 7 | 0.6 | 0 | 3.5 | medium | Y | Y | Y | Y |
| Whole Wheat Bread | bakery | 5 | 400 | 0.7 | 0 | 6.8 | medium | Y | Y | N | N |
| Whole Wheat Roti | bakery | 2.6 | 400 | 0.7 | 0 | 7.5 | medium | Y | Y | N | N |
| Semolina | grain | 0.3 | 1 | 0.2 | 0 | 3.9 | high | N | Y | Y | Y |
| Buckwheat | grain | 0 | 1 | 0.7 | 0 | 10 | low | Y | Y | Y | Y |
| Quinoa | grain | 4.6 | 5 | 0.7 | 0 | 7 | low | Y | Y | Y | Y |
| Rye Flour | grain | 1 | 2 | 0.2 | 0 | 15.1 | low | Y | Y | Y | Y |
| Rice Flour | grain | 0.1 | 0 | 0.1 | 0 | 2.4 | high | N | Y | Y | Y |
| Oat Flour | grain | 1 | 19 | 1.2 | 0 | 6.5 | low | Y | Y | Y | Y |
| Millet Flour | grain | 2 | 8 | 1 | 0 | 8 | medium | Y | Y | Y | Y |
| Corn Tortilla | bakery | 1.5 | 45 | 0.5 | 0 | 6.3 | medium | Y | Y | Y | Y |
| Pita Bread Whole Wheat | bakery | 4 | 450 | 0.6 | 0 | 6 | medium | Y | Y | N | N |
| Plain Oat Cereal | breakfast | 0.9 | 2 | 1.2 | 0 | 10.6 | low | Y | Y | Y | Y |
| Green Lentils | legume | 2 | 6 | 0.2 | 0 | 10.7 | low | N | Y | Y | Y |
| Yellow Split Peas | legume | 8 | 15 | 0.1 | 0 | 25.5 | low | N | Y | Y | Y |
| Chickpeas Dry | legume | 4.8 | 24 | 0.6 | 0 | 12.2 | low | Y | Y | Y | Y |
| Black Chickpeas | legume | 4.8 | 24 | 0.6 | 0 | 12.2 | low | Y | Y | Y | Y |
| Kidney Beans Dry | legume | 2.2 | 24 | 0.3 | 0 | 24.9 | low | Y | Y | Y | Y |
| Black Beans Dry | legume | 2.1 | 5 | 0.1 | 0 | 15.5 | low | Y | Y | Y | Y |
| White Beans Dry | legume | 2.1 | 13 | 0.1 | 0 | 15.2 | low | Y | Y | Y | Y |
| Mung Beans | legume | 2 | 15 | 0.3 | 0 | 16.3 | low | Y | Y | Y | Y |
| Split Mung Dal | legume | 2 | 15 | 0.3 | 0 | 16.3 | low | Y | Y | Y | Y |
| Pigeon Peas | legume | 2.6 | 17 | 0.4 | 0 | 15 | low | Y | Y | Y | Y |
| Black Eyed Peas Dry | legume | 5.8 | 16 | 0.5 | 0 | 10.6 | low | N | Y | Y | Y |
| Soybeans Dry | legume | 7.3 | 2 | 2.9 | 0 | 9.3 | low | N | N | Y | N |
| Edamame | legume | 2.2 | 6 | 0.6 | 0 | 5.2 | low | Y | Y | Y | Y |
| Roasted Chickpeas | snack | 5 | 20 | 0.6 | 0 | 12 | low | Y | Y | Y | Y |
| Besan | grain | 10.8 | 64 | 0.7 | 0 | 10.8 | low | N | Y | Y | Y |
| Tofu | protein | 0.6 | 7 | 0.7 | 0 | 0.3 | low | Y | Y | Y | Y |
| Broccoli | vegetable | 1.7 | 33 | 0.1 | 0 | 2.6 | low | Y | Y | Y | Y |
| Cabbage | vegetable | 3.2 | 18 | 0.03 | 0 | 2.5 | low | Y | Y | Y | Y |
| Carrots | vegetable | 4.7 | 69 | 0.04 | 0 | 2.8 | low | Y | Y | Y | Y |
| Okra | vegetable | 1.2 | 7 | 0.03 | 0 | 3.2 | low | Y | Y | Y | Y |
| Eggplant | vegetable | 3.5 | 2 | 0.03 | 0 | 3 | low | Y | Y | Y | Y |
| Bitter Gourd | vegetable | 0.7 | 5 | 0.02 | 0 | 2.8 | low | Y | Y | Y | Y |
| Zucchini | vegetable | 2.5 | 8 | 0.08 | 0 | 1 | low | Y | Y | Y | Y |
| Pumpkin | vegetable | 2.8 | 1 | 0.1 | 0 | 0.5 | low | Y | Y | Y | Y |
| Mushrooms | vegetable | 2 | 5 | 0.05 | 0 | 1 | low | Y | Y | Y | Y |
| Lettuce | vegetable | 0.8 | 28 | 0.02 | 0 | 1.3 | low | Y | Y | Y | Y |
| Kale | vegetable | 2.3 | 53 | 0.2 | 0 | 4.1 | low | Y | Y | Y | Y |
| Radish | vegetable | 1.9 | 39 | 0.03 | 0 | 1.6 | low | Y | Y | Y | Y |
| Green Beans | vegetable | 3.3 | 6 | 0.1 | 0 | 3.4 | low | Y | Y | Y | Y |
| Celery | vegetable | 1.3 | 80 | 0.04 | 0 | 1.6 | low | Y | Y | Y | Y |
| Asparagus | vegetable | 1.9 | 2 | 0.04 | 0 | 2.1 | low | Y | Y | Y | Y |
| Brussels Sprouts | vegetable | 2.2 | 25 | 0.1 | 0 | 3.8 | low | Y | Y | Y | Y |
| Bottle Gourd Leaves | vegetable | 1 | 20 | 0.1 | 0 | 2 | low | Y | Y | Y | Y |
| Tinda | vegetable | 2 | 3 | 0.1 | 0 | 1.5 | low | Y | Y | Y | Y |
| Drumstick Pods | vegetable | 3.3 | 42 | 0.1 | 0 | 3.2 | low | Y | Y | Y | Y |
| Beetroot | vegetable | 6.8 | 78 | 0.03 | 0 | 2.8 | low | N | Y | Y | Y |
| Sweet Corn | vegetable | 6.3 | 15 | 0.2 | 0 | 2.7 | medium | N | Y | Y | Y |
| Green Onion | vegetable | 2.3 | 16 | 0.1 | 0 | 2.6 | low | Y | Y | Y | Y |
| Garlic | spice | 1 | 17 | 0.1 | 0 | 2.1 | low | Y | Y | Y | Y |
| Ginger | spice | 1.7 | 13 | 0.2 | 0 | 2 | low | Y | Y | Y | Y |
| Strawberries | fruit | 4.9 | 1 | 0.02 | 0 | 2 | low | Y | Y | Y | Y |
| Raspberries | fruit | 4.4 | 1 | 0.02 | 0 | 6.5 | low | Y | Y | Y | Y |
| Blackberries | fruit | 4.9 | 1 | 0.01 | 0 | 5.3 | low | Y | Y | Y | Y |
| Starfruit | fruit | 4 | 2 | 0.02 | 0 | 2.8 | low | Y | Y | Y | Y |
| Lime | fruit | 1.7 | 2 | 0.02 | 0 | 2.8 | low | Y | Y | Y | Y |
| Peach | fruit | 8.4 | 0 | 0.02 | 0 | 1.5 | low | N | Y | Y | Y |
| Pear | fruit | 9.8 | 1 | 0.02 | 0 | 3.1 | low | N | Y | Y | Y |
| Plum | fruit | 9.9 | 0 | 0.06 | 0 | 1.4 | low | N | Y | Y | Y |
| Orange | fruit | 9.4 | 0 | 0.02 | 0 | 2.4 | low | N | Y | Y | Y |
| Papaya | fruit | 7.8 | 8 | 0.1 | 0 | 1.7 | low | N | Y | Y | Y |
| Watermelon | fruit | 6.2 | 1 | 0.02 | 0 | 0.4 | low | N | Y | Y | Y |
| Avocado | fruit | 0.7 | 7 | 2.1 | 0 | 6.7 | low | Y | N | Y | N |
| Mango | fruit | 13.7 | 1 | 0.1 | 0 | 1.6 | medium | N | Y | Y | Y |
| Low Fat Milk | dairy | 5.1 | 44 | 0.6 | 2 | 0 | low | N | Y | Y | Y |
| Plain Greek Yogurt | dairy | 3.2 | 36 | 0.4 | 5 | 0 | low | Y | Y | Y | Y |
| Buttermilk Plain | dairy | 4.8 | 105 | 0.6 | 4 | 0 | low | N | Y | Y | Y |
| Skim Milk Powder | dairy | 52 | 535 | 0.2 | 26 | 0 | medium | N | Y | N | N |
| Egg Whites | egg | 0.7 | 166 | 0 | 0 | 0 | low | Y | Y | N | N |
| Turkey Breast | poultry | 0 | 50 | 0.1 | 60 | 0 | low | Y | Y | Y | Y |
| Chicken Breast | poultry | 0 | 45 | 0.6 | 73 | 0 | low | Y | Y | Y | Y |
| Shrimp | fish | 0 | 111 | 0.1 | 189 | 0 | low | Y | Y | Y | Y |
| Cod Fish | fish | 0 | 54 | 0.1 | 43 | 0 | low | Y | Y | Y | Y |
| Tuna Fresh | fish | 0 | 47 | 0.2 | 38 | 0 | low | Y | Y | Y | Y |
| Trout Fresh | fish | 0 | 52 | 1.1 | 59 | 0 | low | Y | Y | Y | Y |
| Chia Seeds | seed | 0 | 16 | 3.3 | 0 | 34.4 | low | Y | N | Y | N |
| Flaxseed | seed | 1.6 | 30 | 3.7 | 0 | 27.3 | low | Y | N | Y | N |
| Pumpkin Seeds | seed | 1.4 | 7 | 8.7 | 0 | 6 | low | Y | N | Y | N |
| Sunflower Seeds | seed | 2.6 | 9 | 4.5 | 0 | 8.6 | low | Y | N | Y | N |
| Sesame Seeds | seed | 0.3 | 11 | 6.7 | 0 | 11.8 | low | Y | N | Y | N |
| Canola Oil | oil | 0 | 0 | 7.4 | 0 | 0 | low | Y | N | Y | N |
| Sunflower Oil | oil | 0 | 0 | 10.3 | 0 | 0 | low | Y | N | Y | N |
| Mustard Oil | oil | 0 | 0 | 11.6 | 0 | 0 | low | Y | N | Y | N |
| Turmeric | spice | 3.2 | 27 | 1.8 | 0 | 22.7 | low | Y | N | Y | N |
| Cumin | spice | 2.3 | 168 | 0.7 | 0 | 10.5 | low | Y | Y | N | N |
| Coriander Seed | spice | 0.9 | 35 | 0.99 | 0 | 41.9 | low | Y | Y | Y | Y |
| Black Pepper | spice | 0.6 | 20 | 1.4 | 0 | 25.3 | low | Y | Y | Y | Y |
| Cinnamon | spice | 2.2 | 10 | 0.3 | 0 | 53.1 | low | Y | Y | Y | Y |
| Fresh Coriander | herb | 0.9 | 46 | 0.01 | 0 | 2.8 | low | Y | Y | Y | Y |
| Mint Leaves | herb | 0 | 31 | 0.2 | 0 | 6.8 | low | Y | Y | Y | Y |
| Apple Cider Vinegar | condiment | 0.4 | 5 | 0 | 0 | 0 | low | Y | Y | Y | Y |
| Black Tea Brewed | beverage | 0 | 3 | 0 | 0 | 0 | low | N | Y | Y | Y |
| Green Tea Brewed | beverage | 0 | 1 | 0 | 0 | 0 | low | Y | Y | Y | Y |
| Black Coffee Brewed | beverage | 0 | 2 | 0 | 0 | 0 | low | N | Y | Y | Y |
| Drinking Water | beverage | 0 | 0 | 0 | 0 | 0 | low | Y | Y | Y | Y |
| Unsweetened Soy Milk | beverage | 0.6 | 45 | 0.4 | 0 | 0.6 | low | Y | Y | Y | Y |
| Plain Porridge | breakfast | 0.3 | 4 | 0.3 | 0 | 1.7 | low | Y | Y | Y | Y |
| Muesli No Added Sugar | breakfast | 8 | 20 | 1 | 0 | 8 | medium | N | Y | Y | Y |
| Poha | breakfast | 0 | 5 | 0.3 | 0 | 1.5 | high | N | Y | Y | Y |
| Unsalted Popcorn Kernels | snack | 0.9 | 8 | 0.5 | 0 | 14.5 | medium | Y | Y | Y | Y |
| Roasted Makhana | snack | 0 | 5 | 0.1 | 0 | 14.5 | medium | Y | Y | Y | Y |
| Plain Rice Cakes | snack | 0 | 5 | 0.3 | 0 | 4 | high | N | Y | N | Y |
| Whole Grain Pita | bakery | 4 | 400 | 0.6 | 0 | 6 | medium | Y | Y | N | N |
| Sourdough Whole Wheat Bread | bakery | 3 | 450 | 0.6 | 0 | 6 | medium | Y | Y | N | N |
| Fenugreek Leaves | vegetable | 0.7 | 8 | 0.1 | 0 | 3.7 | low | Y | Y | Y | Y |
| Mustard Greens | vegetable | 1.6 | 20 | 0.1 | 0 | 3.2 | low | Y | Y | Y | Y |
| Amaranth Leaves | vegetable | 1.7 | 23 | 0.1 | 0 | 2.1 | low | Y | Y | Y | Y |
| Ridge Gourd | vegetable | 2 | 3 | 0.1 | 0 | 1.5 | low | Y | Y | Y | Y |
| Sponge Gourd | vegetable | 2 | 3 | 0.1 | 0 | 1.5 | low | Y | Y | Y | Y |
| Snake Gourd | vegetable | 1.5 | 2 | 0.1 | 0 | 1.5 | low | Y | Y | Y | Y |
| Ivy Gourd | vegetable | 2 | 3 | 0.1 | 0 | 1.5 | low | Y | Y | Y | Y |
| Cluster Beans | vegetable | 3.2 | 4 | 0.1 | 0 | 3.2 | low | Y | Y | Y | Y |
| Yardlong Beans | vegetable | 3 | 4 | 0.1 | 0 | 3.6 | low | Y | Y | Y | Y |
| Kohlrabi | vegetable | 2.6 | 20 | 0.1 | 0 | 3.6 | low | Y | Y | Y | Y |
| Moringa Leaves | vegetable | 0.5 | 9 | 0.6 | 0 | 2 | low | Y | Y | Y | Y |
| Fennel Bulb | vegetable | 3.9 | 52 | 0.1 | 0 | 3.1 | low | Y | Y | Y | Y |
| Shallots | vegetable | 7.9 | 12 | 0.05 | 0 | 3.2 | low | N | Y | Y | Y |
| Parsley | herb | 0.9 | 56 | 0.1 | 0 | 3.3 | low | Y | Y | Y | Y |
| Dill Leaves | herb | 0 | 61 | 0.1 | 0 | 2.1 | low | Y | Y | Y | Y |
| Basil Leaves | herb | 0.3 | 4 | 0.04 | 0 | 1.6 | low | Y | Y | Y | Y |
| Curry Leaves | herb | 0 | 9 | 0.8 | 0 | 6.4 | low | Y | Y | Y | Y |
| Swiss Chard | vegetable | 1.1 | 213 | 0.1 | 0 | 1.6 | low | Y | Y | N | N |
| Collard Greens | vegetable | 0.5 | 23 | 0.1 | 0 | 4 | low | Y | Y | Y | Y |
| Arugula | vegetable | 2.1 | 27 | 0.1 | 0 | 1.6 | low | Y | Y | Y | Y |
| Jicama | vegetable | 1.8 | 4 | 0.03 | 0 | 4.9 | low | Y | Y | Y | Y |
| Water Spinach | vegetable | 0.4 | 113 | 0.1 | 0 | 2.1 | low | Y | Y | Y | Y |
| Bean Sprouts | vegetable | 4.1 | 6 | 0.05 | 0 | 1.8 | low | Y | Y | Y | Y |
| Enoki Mushrooms | vegetable | 0.2 | 3 | 0.2 | 0 | 2.7 | low | Y | Y | Y | Y |
| Bamboo Shoots | vegetable | 3 | 4 | 0.05 | 0 | 2.2 | low | Y | Y | Y | Y |
| Snow Peas | vegetable | 4 | 5 | 0.05 | 0 | 2.6 | low | N | Y | Y | Y |
| Napa Cabbage | vegetable | 1.2 | 11 | 0.03 | 0 | 1.2 | low | Y | Y | Y | Y |
| Chayote | vegetable | 1.7 | 2 | 0.03 | 0 | 1.7 | low | Y | Y | Y | Y |
| Alfalfa Sprouts | vegetable | 0.2 | 6 | 0.07 | 0 | 1.9 | low | Y | Y | Y | Y |
| Water Chestnuts | vegetable | 4.8 | 14 | 0.05 | 0 | 3 | medium | Y | Y | Y | Y |
| Taro Leaves | vegetable | 3.2 | 3 | 0.2 | 0 | 3.7 | low | Y | Y | Y | Y |
| Fiddlehead Ferns | vegetable | 0.5 | 1 | 0.1 | 0 | 4.3 | low | Y | Y | Y | Y |
| Lentil Sprouts | vegetable | 0.5 | 6 | 0.1 | 0 | 8 | low | Y | Y | Y | Y |
| Pea Shoots | vegetable | 4 | 25 | 0.1 | 0 | 1.8 | low | Y | Y | Y | Y |
| Broccoli Sprouts | vegetable | 1.3 | 9 | 0.1 | 0 | 2.6 | low | Y | Y | Y | Y |
| Red Cabbage | vegetable | 3.8 | 27 | 0.03 | 0 | 2.1 | low | Y | Y | Y | Y |
| Endive | vegetable | 0.3 | 22 | 0.05 | 0 | 3.1 | low | Y | Y | Y | Y |
| Turnip Greens | vegetable | 0.8 | 40 | 0.1 | 0 | 3.2 | low | Y | Y | Y | Y |
| Mustard Leaves | vegetable | 1.6 | 20 | 0.1 | 0 | 3.2 | low | Y | Y | Y | Y |
| Baby Spinach | vegetable | 0.4 | 79 | 0.1 | 0 | 2.2 | low | Y | Y | Y | Y |
| Malabar Spinach | vegetable | 0.4 | 24 | 0.1 | 0 | 2.1 | low | Y | Y | Y | Y |
| Microgreens Mix | vegetable | 1 | 30 | 0.1 | 0 | 2 | low | Y | Y | Y | Y |
| Purslane | vegetable | 0.7 | 45 | 0.1 | 0 | 1.3 | low | Y | Y | Y | Y |
| Jute Leaves | vegetable | 0.3 | 11 | 0.1 | 0 | 4.4 | low | Y | Y | Y | Y |
| Pumpkin Leaves | vegetable | 0.5 | 6 | 0.1 | 0 | 3.5 | low | Y | Y | Y | Y |
| Watercress | vegetable | 0.2 | 41 | 0.03 | 0 | 0.5 | low | Y | Y | Y | Y |
| Celtuce | vegetable | 0.8 | 11 | 0.05 | 0 | 1.7 | low | Y | Y | Y | Y |
| Sorrel Leaves | vegetable | 0.4 | 15 | 0.1 | 0 | 2.9 | low | Y | Y | Y | Y |

## Sources and review notes

- USDA FoodData Central provides food-composition records: [USDA FoodData Central](https://fdc.nal.usda.gov/) and [download datasets](https://fdc.nal.usda.gov/download-datasets/).
- Thresholds are the supplied draft screening rules. General context: [AHA saturated fat](https://www.heart.org/en/healthy-living/healthy-eating/eat-smart/fats/saturated-fats) and [AHA sodium](https://www.heart.org/en/healthy-living/healthy-eating/eat-smart/sodium/how-much-sodium-should-i-eat-per-day).
- BP potassium preference uses fruit/vegetable/legume groups as a proxy because potassium is not in the requested nutrient fields.
- Y/N outcomes include hard safety keywords and draft thresholds; they are not individualized medical advice.
