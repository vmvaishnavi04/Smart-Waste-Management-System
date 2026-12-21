import type { WasteCategoryName, ClassificationGroup } from '../src/types.ts';

export interface SeedWasteCategory {
  category_name: WasteCategoryName;
  classification_group: ClassificationGroup;
  description: string;
  common_examples: string[];
  decomposition_range: string;
  decomposition_factors: string;
  environmental_impact: string;
  recycling_possibility: string;
  preparation_method: string;
  recycling_instructions: string[];
  reuse_suggestions: string[];
  environmental_benefit: string;
  disposal_method: string;
  reference_source: string;
  color_hex: string;
}

export const WASTE_CATEGORY_NAMES: WasteCategoryName[] = [
  'Plastic',
  'Paper',
  'Cardboard',
  'Glass',
  'Metal',
  'Organic waste',
  'E-waste',
  'Textile waste',
  'Other / Unknown waste',
];

export const DECOMPOSITION_DISCLAIMER =
  'All decomposition ranges are approximate scientific estimates rather than guaranteed durations. Actual breakdown depends strongly on temperature, moisture, oxygen availability, UV exposure, microbial activity, material thickness/additives, and whether disposal occurs in an open environment, composting facility, or anaerobic landfill. Decomposition time is distinct from recycling turnaround time.';

export const SEED_WASTE_CATEGORIES: SeedWasteCategory[] = [
  {
    category_name: 'Plastic',
    classification_group: 'Recyclable',
    description:
      'Synthetic polymer packaging and containers including PET bottles, HDPE jugs, polypropylene tubs, and plastic films. Resin identification codes (#1 to #7) govern municipal recycling eligibility.',
    common_examples: [
      'PET water & beverage bottles (#1)',
      'HDPE detergent & milk jugs (#2)',
      'PP yogurt tubs & bottle caps (#5)',
      'Plastic shopping bags & LDPE wrappers (#4)',
    ],
    decomposition_range: 'Estimated 20 to 450+ years (PET bottles: approx. 450 years)',
    decomposition_factors:
      'Polymer resin type, thickness, UV sunlight exposure (photodegradation), thermal conditions, and anaerobic landfill sealing.',
    environmental_impact:
      'Persists for centuries in ecosystems, fragments into microplastics that enter waterways and food chains, and relies heavily on petrochemical feedstocks.',
    recycling_possibility:
      'High for rigid #1 (PET) and #2 (HDPE) containers; moderate to low for #3–#7 mixed or soft film plastics depending on local facility sorting.',
    preparation_method:
      'Empty all liquid and food residue, lightly rinse containers, flatten if permitted, and sort by resin code where required.',
    recycling_instructions: [
      'Separate according to plastic type (check the resin code #1–#7 on the base).',
      'Empty and clean containers to prevent contaminating paper or batch bales.',
      'Send accepted rigid plastics to authorized curbside or drop-off recycling facilities.',
      'Return soft plastic films/bags to retail film drop-off bins rather than standard curbside bins.',
    ],
    reuse_suggestions: [
      'Refill durable food-grade containers for non-food storage or seedling planters.',
      'Switch to reusable stainless steel or glass bottles to reduce single-use plastic.',
    ],
    environmental_benefit:
      'Recycling PET bottles saves up to 60–75% of the energy required compared to producing virgin resin from petroleum.',
    disposal_method: 'Dry Recyclables Bin (Accepted Plastics) or Authorized Plastic Recovery Facility',
    reference_source: 'NOAA Marine Debris Program & US EPA Sustainable Materials Management',
    color_hex: '#2563EB',
  },
  {
    category_name: 'Paper',
    classification_group: 'Recyclable',
    description:
      'Cellulose fiber sheets including office stationery, newspapers, magazines, notebooks, and clean paper packaging.',
    common_examples: [
      'Office printer paper & notebooks',
      'Newspapers & magazines',
      'Clean envelopes & flyers',
      'Kraft paper bags',
    ],
    decomposition_range: 'Estimated 2 to 6 weeks in active aerobic conditions (longer in sealed landfills)',
    decomposition_factors:
      'Moisture level, oxygen flow, paper coatings/laminates, ink density, and microbial presence.',
    environmental_impact:
      'Uncycled paper drives deforestation, pulp-mill water usage, and methane generation when buried in oxygen-poor landfills.',
    recycling_possibility:
      'Very high for clean, dry paper (fibers can typically be repulped 5–7 times before shortening). Greasy or wet paper is not recyclable.',
    preparation_method:
      'Keep completely dry and clean, remove plastic window film or heavy metal bindings, and keep separated from food/liquid waste.',
    recycling_instructions: [
      'Keep dry and clean so cellulose fibers remain usable for pulping.',
      'Separate from food-soiled, waxed, or laminated materials.',
      'Send clean sheets, newspapers, and magazines to municipal paper recycling.',
    ],
    reuse_suggestions: [
      'Use blank backs of printed pages as scratch pads or draft print sheets.',
      'Shred clean unbleached paper for brown carbon material in home composting.',
    ],
    environmental_benefit:
      'Recycling one metric ton of paper conserves approximately 17 mature trees and significantly lowers water and energy consumption.',
    disposal_method: 'Clean Paper Recycling Stream (or Compost if unbleached & shredded)',
    reference_source: 'US EPA Paper Recycling Guidelines & UNEP Waste Management Outlook',
    color_hex: '#0D9488',
  },
  {
    category_name: 'Cardboard',
    classification_group: 'Recyclable',
    description:
      'Corrugated shipping cartons and paperboard boxes made from layered kraft pulp fibers.',
    common_examples: [
      'Corrugated shipping & e-commerce boxes',
      'Cereal & dry-goods paperboard cartons',
      'Egg cartons (molded pulp)',
      'Cardboard tubes & dividers',
    ],
    decomposition_range: 'Estimated 2 months in moist aerobic soil (longer when dry or compacted in landfills)',
    decomposition_factors:
      'Corrugation thickness, moisture, oxygen availability, plastic packing tape, and wax coatings.',
    environmental_impact:
      'Bulky unflattened cardboard rapidly consumes landfill volume and releases methane under anaerobic decomposition.',
    recycling_possibility:
      'Very high for clean, dry corrugated cardboard and paperboard. Grease-soaked sections (such as oily pizza box bottoms) should be torn off and composted instead.',
    preparation_method:
      'Flatten boxes completely to save collection volume, remove excess plastic tape/foam inserts, and separate grease-contaminated sections.',
    recycling_instructions: [
      'Flatten boxes completely before placing in collection bins.',
      'Remove contamination such as packing peanuts, plastic wrap, and heavily greased sections.',
      'Keep dry and send to municipal or commercial cardboard recycling.',
    ],
    reuse_suggestions: [
      'Reuse sturdy shipping boxes for moving, parcel returns, or home organization.',
      'Use plain unprinted corrugated sheets as weed-barrier mulch in garden beds.',
    ],
    environmental_benefit:
      'Corrugated cardboard recycling recovers high-value long wood fibers and reduces virgin timber demand.',
    disposal_method: 'Flattened Cardboard Recycling Stream',
    reference_source: 'US EPA Corrugated Cardboard Facts & NOAA Marine Debris Estimates',
    color_hex: '#B45309',
  },
  {
    category_name: 'Glass',
    classification_group: 'Recyclable',
    description:
      'Inorganic silicate containers including clear, green, and amber beverage bottles and food jars.',
    common_examples: [
      'Clear, amber & green beverage bottles',
      'Condiment, jam & pickle jars',
      'Cosmetic glass containers (empty)',
    ],
    decomposition_range: 'May persist for thousands of years (non-biodegradable inert silica)',
    decomposition_factors:
      'Glass does not biodegrade biologically; it only undergoes extremely slow physical weathering and abrasion over millennia.',
    environmental_impact:
      'Although chemically inert, discarded glass poses physical injury hazards and wastes high-temperature furnace energy when virgin silica sand is melted instead of cullet.',
    recycling_possibility:
      'Infinitely recyclable without loss of material purity when separated properly (note: window glass, mirrors, and Pyrex require separate disposal).',
    preparation_method:
      'Empty and rinse jars/bottles, remove metal lids (recycle lids separately), and avoid breaking glass when placing in collection.',
    recycling_instructions: [
      'Separate glass containers from ceramics, light bulbs, mirrors, and window glass.',
      'Rinse out food or beverage residue and follow local color-sorting rules where required.',
      'Follow local glass collection or bottle-bank drop-off guidelines.',
    ],
    reuse_suggestions: [
      'Sanitize wide-mouth food jars for bulk pantry storage, spices, or overnight oats.',
      'Use returnable deposit glass bottle programs where available.',
    ],
    environmental_benefit:
      'Using recycled glass cullet lowers furnace melting temperatures, cutting energy use and industrial CO2 emissions.',
    disposal_method: 'Dedicated Glass Recycling Bin or Municipal Glass Drop-Off Bank',
    reference_source: 'Glass Packaging Institute & US EPA Glass Material-Specific Data',
    color_hex: '#0284C7',
  },
  {
    category_name: 'Metal',
    classification_group: 'Recyclable',
    description:
      'Ferrous and non-ferrous metal waste including aluminum beverage cans, tin-plated steel food cans, clean foil, and scrap metal.',
    common_examples: [
      'Aluminum soda & beverage cans',
      'Steel/tin canned-food containers',
      'Clean aluminum foil trays',
      'Metal bottle caps & lids',
    ],
    decomposition_range: 'Estimated 50 to 200+ years (Aluminum cans: approx. 80–200 years; tin/steel: approx. 50 years)',
    decomposition_factors:
      'Metal alloy type (iron oxidizes faster than aluminum), salinity, humidity, soil pH, and protective interior lacquers.',
    environmental_impact:
      'Mining virgin bauxite and iron ore is highly energy-intensive, disturbs ecosystems, and generates substantial greenhouse gas emissions.',
    recycling_possibility:
      'Exceptionally high—both aluminum and steel can be recycled repeatedly with virtually no degradation in structural properties.',
    preparation_method:
      'Empty and rinse cans to remove food residue, tuck sharp lids safely inside steel cans, and keep aerosols completely empty.',
    recycling_instructions: [
      'Separate aluminum and steel where local collection guidelines request sorting.',
      'Rinse food cans clean and ball up clean aluminum foil so small scraps are not lost in sorting.',
      'Send to curbside metal recycling or authorized scrap metal recovery facilities.',
    ],
    reuse_suggestions: [
      'Repurpose sturdy tin cans (with smoothed rims) as desk organizers or small planters.',
      'Take bulky metal hardware or appliances to municipal scrap-metal drop-off yards.',
    ],
    environmental_benefit:
      'Recycling aluminum uses roughly 95% less energy than smelting primary aluminum from virgin bauxite ore.',
    disposal_method: 'Metal Recyclables Bin or Authorized Scrap Metal Facility',
    reference_source: 'US EPA Aluminum & Steel Data & NOAA Marine Debris Program',
    color_hex: '#475569',
  },
  {
    category_name: 'Organic waste',
    classification_group: 'Biodegradable',
    description:
      'Biodegradable plant and food matter including fruit peels, vegetable scraps, coffee grounds, tea leaves, eggshells, and yard trimmings.',
    common_examples: [
      'Banana peels, apple cores & citrus rinds',
      'Vegetable trimmings & leftover food scraps',
      'Coffee grounds & unbleached paper tea bags',
      'Garden leaves, grass clippings & small twigs',
    ],
    decomposition_range: 'Estimated a few weeks to several months depending on composting conditions',
    decomposition_factors:
      'Temperature, moisture balance, oxygen aeration, carbon-to-nitrogen ratio, particle size, and aerobic composting vs. anaerobic landfilling.',
    environmental_impact:
      'When sent to sealed landfills without oxygen, organic waste generates methane—a potent greenhouse gas. Proper aerobic composting returns nutrients safely to soil.',
    recycling_possibility:
      'Fully compostable or convertible into biogas/digestate via anaerobic digestion rather than traditional material recycling.',
    preparation_method:
      'Remove all stickers, rubber bands, plastic wrappers, and twist ties before composting; chop bulky scraps to speed microbial breakdown.',
    recycling_instructions: [
      'Compost suitable fruit, vegetable, coffee, and garden waste in a home bin or community composter.',
      'Use approved municipal organic / green-bin waste collection where available.',
      'Keep plastic packaging and non-compostable utensils strictly out of organic streams.',
    ],
    reuse_suggestions: [
      'Use vegetable peels and herb stems to simmer homemade broth before composting.',
      'Apply finished compost as nutrient-rich soil amendment for indoor plants or gardens.',
    ],
    environmental_benefit:
      'Diverting organic scraps from landfills curbs methane emissions and builds moisture-retaining, fertile topsoil.',
    disposal_method: 'Home Composting, Anaerobic Digester, or Approved Municipal Organics Bin',
    reference_source: 'US EPA Composting at Home & FAO Food Waste Environmental Guidelines',
    color_hex: '#16A34A',
  },
  {
    category_name: 'E-waste',
    classification_group: 'Non-recyclable',
    description:
      'Discarded electrical and electronic devices, circuit boards, cables, chargers, batteries, and small appliances containing hazardous metals and recoverable precious elements.',
    common_examples: [
      'Smartphones, chargers & USB cables',
      'Lithium-ion & alkaline batteries',
      'Circuit boards, keyboards & computer mice',
      'LED bulbs, headphones & small appliances',
    ],
    decomposition_range: 'Persists for centuries to millennia (metallic & polymer components do not safely biodegrade)',
    decomposition_factors:
      'Composite plastics, heavy metals (lead, mercury, cadmium), flame retardants, and battery electrolytes degrade erratically and leach toxins.',
    environmental_impact:
      'Improper disposal leaches heavy metals into soil and groundwater and poses severe fire risks from damaged lithium-ion batteries in garbage trucks and sorting plants.',
    recycling_possibility:
      'Not accepted in household curbside recycling—requires specialized certified e-waste dismantling to recover gold, copper, cobalt, and rare earths safely.',
    preparation_method:
      'Back up and factory-wipe personal data from devices, tape terminals of loose batteries to prevent short circuits, and keep intact.',
    recycling_instructions: [
      'Never mix electronic waste or batteries with regular household trash or curbside recycling.',
      'Back up and securely erase personal data on phones, drives, and computers.',
      'Take devices, cables, and batteries to authorized e-waste collection centres or retailer take-back programs.',
    ],
    reuse_suggestions: [
      'Repair, upgrade, or donate working electronics to schools or community tech refurbishers.',
      'Use manufacturer trade-in programs for end-of-life smartphones and laptops.',
    ],
    environmental_benefit:
      'Certified e-waste recovery prevents toxic heavy-metal pollution and recovers valuable copper, gold, and palladium with lower mining impact.',
    disposal_method: 'Authorized Certified E-Waste Collection Centre (Hazardous / Special Stream)',
    reference_source: 'UNEP Global E-waste Monitor & US EPA Electronics Donation and Recycling',
    color_hex: '#DC2626',
  },
  {
    category_name: 'Textile waste',
    classification_group: 'Recyclable',
    description:
      'Discarded garments, fabrics, linens, footwear, and fibers made from natural materials (cotton, wool) or synthetic polymers (polyester, nylon).',
    common_examples: [
      'Worn clothing & t-shirts',
      'Denim jeans, towels & bed linens',
      'Canvas bags & fabric scraps',
      'Matched footwear & accessories',
    ],
    decomposition_range: 'Natural fibers: approx. 1 week to 5 months (cotton) or 1–5 years (wool); Synthetics (polyester/nylon): approx. 20 to 200+ years',
    decomposition_factors:
      'Natural vs. synthetic fiber blend, chemical dyes/finishes, moisture, oxygen, and soil microorganisms.',
    environmental_impact:
      'Textile production requires immense freshwater and energy; landfilled textiles shed synthetic microfibers and dye chemicals while releasing greenhouse gases.',
    recycling_possibility:
      'High reuse potential for wearable items; clean unwearable textiles can be mechanically shredded into insulation, rags, or recycled fibers via specialized drop-offs.',
    preparation_method:
      'Wash and thoroughly dry garments before donating or placing in textile drop-off bins; keep moldy or oil-soaked rags separate.',
    recycling_instructions: [
      'Donate clean, wearable clothing and paired shoes to charities, shelters, or thrift stores.',
      'Place clean but worn-out textiles in authorized textile recycling drop-off boxes.',
      'Avoid putting loose fabrics in standard curbside recycling bins where they tangle sorting machinery.',
    ],
    reuse_suggestions: [
      'Mend minor tears, alter garments, or participate in local clothing swaps.',
      'Cut worn cotton t-shirts and towels into washable household cleaning cloths.',
    ],
    environmental_benefit:
      'Extending garment life by even 9 months significantly lowers carbon, water, and waste footprints per item.',
    disposal_method: 'Donation Center, Textile Take-Back Drop-Off, or Fiber Recycling Facility',
    reference_source: 'UNEP Textiles Circularity Report & US EPA Textiles Material-Specific Data',
    color_hex: '#7C3AED',
  },
  {
    category_name: 'Other / Unknown waste',
    classification_group: 'Non-recyclable',
    description:
      'Composite multi-layer materials, heavily contaminated items, ceramics, hygiene waste, or objects detected below the confidence threshold that require manual verification.',
    common_examples: [
      'Multi-layer chip bags & foil pouches',
      'Broken ceramics, mirrors & styrofoam',
      'Contaminated packaging or uncertain items',
      'Disposable hygiene & medical waste',
    ],
    decomposition_range: 'Varies widely (several decades to over 500 years depending on composite materials)',
    decomposition_factors:
      'Laminated multi-material layers, moisture, oxygen exposure, and chemical stabilizers prevent uniform biodegradation.',
    environmental_impact:
      'Placing uncertain or non-recyclable items into recycling bins causes "wish-cycling" contamination that can force entire recycling loads to be landfilled.',
    recycling_possibility:
      'Generally non-recyclable via standard municipal curbside programs; inspect item labels manually before deciding.',
    preparation_method:
      'Manually verify resin codes or municipal lookup guides; when still uncertain or contaminated, place in residual waste to protect clean recycling batches.',
    recycling_instructions: [
      'Inspect the object closely for recycling symbols or local municipal acceptance guidelines.',
      'Do not place uncertain or heavily contaminated items in the recycling bin ("when in doubt, keep recyclables clean").',
      'Dispose of verified residual waste through regular municipal waste collection or specialized hazardous drop-off if chemical/medical.',
    ],
    reuse_suggestions: [
      'Look for single-material or refillable product alternatives to replace multi-layer packaging.',
      'Retake the photo under clear lighting if the ML model flagged the item with low confidence.',
    ],
    environmental_benefit:
      'Keeping non-recyclable items out of clean recycling streams protects recovery rates for glass, paper, plastic, and metal.',
    disposal_method: 'Manual Verification -> Municipal Residual Waste or Specialized Drop-Off',
    reference_source: 'US EPA Recycling Contamination Prevention Guidelines',
    color_hex: '#64748B',
  },
];

export const CATEGORY_MAP: Record<WasteCategoryName, SeedWasteCategory> = SEED_WASTE_CATEGORIES.reduce(
  (acc, item) => {
    acc[item.category_name] = item;
    return acc;
  },
  {} as Record<WasteCategoryName, SeedWasteCategory>
);

export function normalizeWasteCategory(raw: string): WasteCategoryName {
  const cleaned = (raw || '').trim().toLowerCase();
  if (cleaned === 'plastic' || cleaned.includes('plastic')) return 'Plastic';
  if (cleaned === 'cardboard' || cleaned.includes('cardboard') || cleaned.includes('corrugated')) return 'Cardboard';
  if (cleaned === 'paper' || cleaned.includes('paper') || cleaned.includes('newspaper') || cleaned.includes('magazine')) return 'Paper';
  if (cleaned === 'glass' || cleaned.includes('glass')) return 'Glass';
  if (cleaned === 'metal' || cleaned.includes('metal') || cleaned.includes('aluminum') || cleaned.includes('aluminium') || cleaned.includes('steel') || cleaned.includes('tin')) return 'Metal';
  if (cleaned === 'organic' || cleaned.includes('organic') || cleaned.includes('food') || cleaned.includes('compost') || cleaned.includes('biodegradable') || cleaned.includes('fruit') || cleaned.includes('vegetable')) return 'Organic waste';
  if (cleaned === 'e-waste' || cleaned.includes('e-waste') || cleaned.includes('ewaste') || cleaned.includes('electronic') || cleaned.includes('battery') || cleaned.includes('circuit')) return 'E-waste';
  if (cleaned === 'textile' || cleaned.includes('textile') || cleaned.includes('cloth') || cleaned.includes('fabric') || cleaned.includes('garment')) return 'Textile waste';
  return 'Other / Unknown waste';
}
