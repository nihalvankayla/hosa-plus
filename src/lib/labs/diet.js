import { fromBank, mix } from './desk.js'
import { int, pick, round } from './random.js'

/* Food labels: every number is made up, but the math always works. */
const FOODS = ['Granola', 'Frozen lasagna', 'Trail mix', 'Yogurt cup', 'Veggie burger', 'Protein bar', 'Tomato soup', 'Mac and cheese', 'Peanut crackers', 'Bean burrito']
// Daily Values on the current FDA label.
export const DAILY = { 'Total Fat': [78, 'g'], 'Saturated Fat': [20, 'g'], Sodium: [2300, 'mg'], 'Total Carbohydrate': [275, 'g'], 'Dietary Fiber': [28, 'g'], 'Added Sugars': [50, 'g'], Calcium: [1300, 'mg'], Iron: [18, 'mg'], Potassium: [4700, 'mg'] }

function makeLabel(rand) {
  const fat = int(rand, 2, 18)
  const carbs = int(rand, 10, 48)
  const protein = int(rand, 2, 24)
  return { food: pick(rand, FOODS), servings: int(rand, 2, 6), fat, carbs, protein, sodium: int(rand, 8, 86) * 10, calories: fat * 9 + carbs * 4 + protein * 4 }
}
export function makeLabelMath(rand = Math.random, type = pick(rand, ['calories', 'fat', 'value', 'package'])) {
  const label = makeLabel(rand)
  if (type === 'calories') return { kind: 'number', tag: 'Food label', label, hide: 'calories', q: 'How many calories are in one serving?', answer: label.calories, unit: 'calories', steps: [`Fat: ${label.fat} g × 9 = ${label.fat * 9}`, `Carbohydrate: ${label.carbs} g × 4 = ${label.carbs * 4}`, `Protein: ${label.protein} g × 4 = ${label.protein * 4}`, `Total = ${label.calories} calories`] }
  if (type === 'fat') { const answer = round((label.fat * 900) / label.calories); return { kind: 'number', tag: 'Food label', label, q: 'What percent of the calories come from fat?', answer, unit: '%', within: 1, steps: [`Fat calories: ${label.fat} g × 9 = ${label.fat * 9}`, `${label.fat * 9} ÷ ${label.calories} × 100 = ${answer}%`] } }
  if (type === 'package') return { kind: 'number', tag: 'Food label', label, q: 'You eat the whole package. How much sodium is that?', answer: label.sodium * label.servings, unit: 'mg', steps: [`${label.sodium} mg × ${label.servings} servings = ${label.sodium * label.servings} mg`, `The Daily Value for sodium is 2,300 mg.`] }
  const [name, [daily, unit]] = pick(rand, Object.entries(DAILY))
  const amount = Math.max(1, Math.round((daily * int(rand, 2, 9)) / 20))
  const answer = round((amount / daily) * 100)
  return { kind: 'number', tag: 'Daily Value', q: `One serving has ${amount.toLocaleString('en-US')} ${unit} of ${name.toLowerCase()}. The Daily Value is ${daily.toLocaleString('en-US')} ${unit}. What percent is that?`, answer, unit: '%', within: 1, steps: [`${amount} ÷ ${daily} × 100 = ${answer}%`, answer >= 20 ? '20% or more is high.' : answer <= 5 ? '5% or less is low.' : '5% or less is low, and 20% or more is high.'] }
}

export const MEALS = [
  ['A patient on hemodialysis has to limit potassium. Which snack fits best?', 'A small apple', ['A banana', 'A baked potato', 'A glass of orange juice'], 'Apples are low in potassium. Bananas, potatoes, and oranges are high.'],
  ['A teen with celiac disease is ordering dinner.', 'Grilled chicken with rice and vegetables', ['Barley and vegetable soup', 'Turkey on rye bread', 'Whole-wheat pasta with marinara'], 'Wheat, barley, and rye all have gluten. Plain rice does not.'],
  ['A patient taking warfarin asks about leafy greens.', 'Eat about the same amount each week', ['Eat as much kale as possible', 'Never eat vegetables again', 'Add a daily vitamin K pill'], 'Vitamin K works against warfarin, so sudden changes shift how fast the blood clots. Steady is the goal.'],
  ['An adult with type 2 diabetes wants a breakfast that won’t spike blood sugar.', 'Oatmeal with nuts and an egg', ['Pancakes with syrup', 'A muffin and a large juice', 'Frosted cereal with skim milk'], 'Fiber, protein, and fat slow down how fast sugar enters the blood.'],
  ['A student with diabetes is shaky but awake. Glucose is 62 mg/dL.', 'Half a cup (4 oz) of juice', ['A handful of peanuts', 'A cheese stick', 'A diet soda'], 'Give about 15 grams of fast sugar, then check again in 15 minutes. Fat and protein work too slowly.'],
  ['A patient with heart failure is on a 2-gram sodium diet.', 'Baked chicken with fresh green beans', ['Canned soup with crackers', 'A ham and cheese sandwich', 'Frozen pepperoni pizza'], 'Canned, cured, and frozen foods carry the most sodium.'],
  ['A patient’s LDL cholesterol is high.', 'Baked salmon with beans', ['Fried chicken with the skin on', 'Steak cooked in butter', 'A bacon cheeseburger'], 'Swap saturated fat for unsaturated fat and soluble fiber.'],
  ['A patient with gout is trying to avoid another flare.', 'Low-fat yogurt with cherries', ['Liver and onions', 'Sardines and beer', 'A plate of mussels'], 'Organ meat, some seafood, and beer raise uric acid. Low-fat dairy does not.'],
  ['A newborn screen finds phenylketonuria (PKU).', 'Special formula low in phenylalanine', ['Regular cow’s milk formula', 'A high-protein formula', 'No change until age one'], 'People with PKU can’t break down phenylalanine, an amino acid. The buildup harms the brain. Aspartame contains it too.'],
  ['A patient takes an MAOI for depression. Which food is safest?', 'Fresh cottage cheese', ['Aged cheddar', 'Salami', 'Sauerkraut'], 'Aged, cured, and fermented foods are high in tyramine, which can send blood pressure dangerously high with an MAOI.'],
  ['A teen with lactose intolerance needs more calcium.', 'Calcium-fortified soy milk', ['A milkshake', 'Cream of broccoli soup', 'Ice cream'], 'Fortified soy milk has calcium without lactose.'],
  ['A patient with iron deficiency wants to absorb more iron from cereal.', 'Have it with orange juice', ['Have it with coffee', 'Have it with black tea', 'Have it with a calcium pill'], 'Vitamin C boosts plant iron. Coffee, tea, and calcium block it.'],
  ['A stroke patient coughs whenever they drink water.', 'Thickened liquids after a swallow evaluation', ['Thin water through a straw', 'Dry crackers', 'Drinking while lying flat'], 'Thin liquids are the easiest to breathe in by accident. A speech-language pathologist decides the texture.'],
  ['After gastric bypass, a patient gets cramps and diarrhea right after eating.', 'Small, high-protein meals, with drinks between meals', ['Large meals twice a day', 'Juice and candy between meals', 'Plenty of water during meals'], 'This is dumping syndrome. Sugar and large volumes rush into the small intestine.'],
  ['A patient gets heartburn every night.', 'Eat a small dinner at least three hours before bed', ['Drink peppermint tea at bedtime', 'Have chocolate before lying down', 'Eat one large late dinner'], 'Large late meals, mint, and chocolate all make reflux worse.'],
  ['A patient has diverticulosis and no symptoms today.', 'High-fiber foods and plenty of water', ['Low fiber for life', 'White bread and rice only', 'Less water with meals'], 'Fiber keeps stool soft and lowers pressure in the colon. Low fiber is only used during a flare.'],
  ['The order says clear liquids only.', 'Broth, apple juice, and gelatin', ['Milk and cream soup', 'Yogurt and pudding', 'Orange juice with pulp'], 'If you can see through it at room temperature, it is a clear liquid.'],
  ['A patient has burns over 30% of the body.', 'High calories and high protein', ['Low protein', 'Calorie restriction', 'Clear liquids for two weeks'], 'Burns raise energy use sharply, and new tissue needs protein.'],
  ['A child with cystic fibrosis is underweight.', 'High-calorie, high-fat meals with pancreatic enzymes', ['A low-fat diet', 'A low-salt diet', 'Enzymes only at bedtime'], 'Thick mucus blocks pancreatic enzymes, so fat isn’t absorbed. Salt is lost in sweat, so it isn’t limited.'],
  ['A patient with COPD gets too tired to finish meals.', 'Small, frequent, high-calorie meals', ['Three large meals', 'Skipping breakfast', 'Low-calorie salads'], 'A full stomach pushes on the diaphragm, and labored breathing burns extra calories.'],
  ['A pregnant patient has morning nausea.', 'Dry crackers before getting out of bed', ['A greasy breakfast', 'An empty stomach until noon', 'Coffee first thing'], 'Small, dry, bland foods settle the stomach. An empty stomach makes nausea worse.'],
  ['Which food is unsafe for a 7-month-old?', 'Honey', ['Iron-fortified cereal', 'Pureed squash', 'Mashed avocado'], 'Honey can carry spores that cause infant botulism. Wait until age one.', 'Pick the unsafe food'],
  ['A patient with cirrhosis has fluid building up in the belly.', 'Limit sodium', ['Limit all protein for good', 'Add salt to every meal', 'Drink extra fluids'], 'Sodium holds on to water, which makes ascites worse.'],
  ['A patient with gallstones gets pain after eating.', 'Baked fish, rice, and steamed carrots', ['Fried chicken and fries', 'Cheese pizza', 'Ice cream'], 'Fat makes the gallbladder squeeze, which causes the pain.'],
  ['A patient with severe anorexia nervosa starts eating again in the hospital.', 'Raise calories slowly and check phosphorus', ['Give 4,000 calories the first day', 'Skip blood tests', 'Give only sugar water'], 'Feeding too fast causes refeeding syndrome. Phosphorus, potassium, and magnesium drop, which can stop the heart.'],
  ['A patient keeps making calcium oxalate kidney stones.', 'Drink enough water to keep urine pale', ['Cut out all calcium', 'Eat spinach every day', 'Take large doses of vitamin C'], 'Water helps most. Normal food calcium binds oxalate in the gut, while spinach and extra vitamin C add oxalate.'],
  ['A patient with high blood pressure asks for an eating plan.', 'The DASH diet', ['The ketogenic diet', 'A clear liquid diet', 'A gluten-free diet'], 'DASH is rich in fruits, vegetables, and low-fat dairy, and low in sodium.'],
]
const NUTRIENTS = ['Vitamin A', 'Vitamin C', 'Vitamin D', 'Vitamin K', 'Vitamin B12', 'Thiamin (B1)', 'Niacin (B3)', 'Folate', 'Iodine', 'Iron', 'Zinc', 'Calcium', 'Potassium', 'Protein']
export const SHORTAGES = [
  ['A child can’t see well in dim light, and the eyes are dry.', 'Vitamin A', 'Vitamin A builds the pigment used for night vision. Find it in liver, carrots, and sweet potatoes.'],
  ['Gums bleed, and small wounds won’t heal. The patient hasn’t eaten fruit in months.', 'Vitamin C', 'This is scurvy. Vitamin C is needed to make collagen.'],
  ['A toddler’s legs are bowed, and he rarely goes outside.', 'Vitamin D', 'This is rickets. Vitamin D helps the body absorb calcium.'],
  ['A patient on long-term antibiotics bruises easily and bleeds too long.', 'Vitamin K', 'Gut bacteria make some vitamin K, and the liver needs it to make clotting factors.'],
  ['A longtime vegan has tingling feet and large, pale red blood cells.', 'Vitamin B12', 'B12 is found naturally only in animal foods. A shortage harms nerves and red blood cells.'],
  ['A patient with alcohol use disorder is confused and walks unsteadily.', 'Thiamin (B1)', 'Low thiamin causes beriberi and Wernicke encephalopathy.'],
  ['A patient has a rash on sun-exposed skin, diarrhea, and memory problems.', 'Niacin (B3)', 'This is pellagra. Remember the three Ds: dermatitis, diarrhea, and dementia.'],
  ['A baby is born with a neural tube defect.', 'Folate', 'People who could become pregnant need 400 micrograms of folic acid a day, starting before pregnancy.'],
  ['A patient’s thyroid is swollen, and the family doesn’t use iodized salt.', 'Iodine', 'The swelling is a goiter. The thyroid needs iodine to make its hormones.'],
  ['A runner is pale and tired and craves ice.', 'Iron', 'Iron carries oxygen in hemoglobin. Craving ice is a form of pica.'],
  ['Food tastes like nothing, and a cut is healing slowly.', 'Zinc', 'Zinc supports taste, immunity, and wound healing.'],
  ['An older adult breaks a hip after a small fall. A scan shows thin bones.', 'Calcium', 'Osteoporosis builds over years. Calcium and vitamin D work together.'],
  ['A patient taking a diuretic has weak muscles and an irregular heartbeat.', 'Potassium', 'Many diuretics flush out potassium, which nerves and the heart depend on.'],
  ['A child has thin arms but a swollen belly and puffy feet.', 'Protein', 'This is kwashiorkor. With too little protein in the blood, fluid leaks into tissue.'],
]
const LACKING = SHORTAGES.map(([scene, answer, why], index) => [scene, answer, [3, 6, 10].map((step) => NUTRIENTS[(index + step) % NUTRIENTS.length]), why])
export const makeDietSet = (rand = Math.random) => mix(rand, [
  ...fromBank(rand, 'Meal pick', 'What’s the best choice?', MEALS, 4),
  ...fromBank(rand, 'Nutrient sleuth', 'Which nutrient is most likely low?', LACKING, 2),
  ...['calories', 'fat', 'value', 'package'].map((type) => makeLabelMath(rand, type)),
])
