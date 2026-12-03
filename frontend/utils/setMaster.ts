import set19Data from '../tft_set_19.json';
import itemIconMapData from './item_icon_map.json';
import champIconMapData from './champ_icon_map.json';
import itemNameJpMapData from './item_name_jp_map.json';

const itemIconMap = itemIconMapData as Record<string, string>;
const champIconMap = champIconMapData as Record<string, string>;
const itemNameJpMap = itemNameJpMapData as Record<string, string>;

export interface MasterChampionUnlock {
  condition: string;
  levelRequired?: number;
}

export interface MasterChampion {
  id: string;
  name: string;
  en_name?: string;
  cost: number;
  traits: string[];
  icon: string;
  splash?: string;
  skill?: {
    name: string;
    type: string;
    description: string;
  };
  unlock?: MasterChampionUnlock;
}

export interface MasterItem {
  id: string;
  name: string;
  en_name?: string;
  category?: string;
  emblemTrait?: string;
  icon: string;
  desc?: string;
}

export interface MasterAugment {
  id: string;
  name: string;
  en_name?: string;
  icon: string;
  tier?: string;
  desc?: string;
}

export interface MasterTrait {
  id: string;
  name: string;
  en_name?: string;
  type?: string;
  thresholds?: number[];
  icon: string;
  description?: string;
  champions?: string[];
}

export type AugmentTier = 'silver' | 'gold' | 'prismatic';

export interface AugmentTierStyle {
  tier: AugmentTier;
  label: string;
  badgeBg: string;
  badgeText: string;
  cardBorder: string;
  cardBg: string;
  cardText: string;
  cardSelectedBorder: string;
  cardSelectedBg: string;
  cardSelectedText: string;
  glow: string;
}

const PVE_KEYWORDS = [
  "ダミー", "宝箱", "金床", "Dummy", "Chest", "ArmoryKey"
];

// Pre-indexed fast lookup maps
const championList: MasterChampion[] = [];
const championMap = new Map<string, MasterChampion>();
const championByNameMap = new Map<string, MasterChampion>();

const itemList: MasterItem[] = [];
const itemMap = new Map<string, MasterItem>();
const itemByNameMap = new Map<string, MasterItem>();

const augmentList: MasterAugment[] = [];
const augmentMap = new Map<string, MasterAugment>();
const augmentByNameMap = new Map<string, MasterAugment>();

const traitList: MasterTrait[] = [];
const traitMap = new Map<string, MasterTrait>();
const traitByNameMap = new Map<string, MasterTrait>();

// Set 19 (Prismatic Tour) Authoritative Maps
export const CHAMP_COST_MAP: { [key: string]: number } = {};
export const TRAIT_THRESHOLDS_MAP: { [key: string]: number[] } = {};
export const EMBLEM_TO_TRAIT_MAP: { [key: string]: string } = {};

// 1. Load Champions from tft_set_19.json (94 champions: Cost 1-5 + Cost 7)
((set19Data as any).champions || []).forEach((c: any) => {
  const id = String(c.id || '');
  const name = String(c.name || '');
  const enName = String(c.en_name || '');
  const cost = Number(c.cost || 1);
  if (!id || !name) return;

  const champObj: MasterChampion = {
    id,
    name,
    en_name: enName,
    cost,
    traits: Array.isArray(c.traits) ? c.traits : [],
    icon: String(c.icon || ''),
    splash: String(c.splash || ''),
    skill: c.skill,
    unlock: c.unlock && c.unlock.condition ? {
      condition: String(c.unlock.condition),
      ...(c.unlock.levelRequired ? { levelRequired: Number(c.unlock.levelRequired) } : {})
    } : undefined,
  };

  championList.push(champObj);

  // Register exact ID and names first
  championMap.set(id.toLowerCase(), champObj);
  championByNameMap.set(name.toLowerCase(), champObj);
  if (enName) {
    championByNameMap.set(enName.toLowerCase(), champObj);
  }

  CHAMP_COST_MAP[id] = cost;
  CHAMP_COST_MAP[id.toLowerCase()] = cost;
  CHAMP_COST_MAP[name] = cost;
  CHAMP_COST_MAP[name.toLowerCase()] = cost;
  if (enName) {
    CHAMP_COST_MAP[enName] = cost;
    CHAMP_COST_MAP[enName.toLowerCase()] = cost;
  }

  // Register clean alias only if not already occupied (prevents K/DA vs True Damage Akali collision)
  const cleanId = id
    .replace(/^(DA_19_|TFT19_|DA_)/i, '')
    .replace(/19$/i, '')
    .trim();
  if (cleanId) {
    const cleanLower = cleanId.toLowerCase();
    if (!championMap.has(cleanLower)) {
      championMap.set(cleanLower, champObj);
    }
    if (!CHAMP_COST_MAP[cleanLower]) {
      CHAMP_COST_MAP[cleanId] = cost;
      CHAMP_COST_MAP[cleanLower] = cost;
    }
  }
});

// 2. Load Traits from tft_set_19.json (50 traits: origins, classes, unique)
const rawTraitsDict = (set19Data as any).traits || {};
const rawTraitsAll: any[] = Array.isArray(rawTraitsDict)
  ? rawTraitsDict
  : [
      ...(rawTraitsDict.origins || []),
      ...(rawTraitsDict.classes || []),
      ...(rawTraitsDict.unique || []),
    ];

rawTraitsAll.forEach((t: any) => {
  const id = String(t.id || `TFT19_Trait_${t.name || ''}`);
  const name = String(t.name || '');
  const enName = String(t.en_name || '');
  const thresholds: number[] = Array.isArray(t.thresholds) && t.thresholds.length > 0 ? t.thresholds : [1];
  if (!name) return;

  const traitObj: MasterTrait = {
    id,
    name,
    en_name: enName,
    type: t.type,
    thresholds,
    icon: String(t.icon || ''),
    description: String(t.description || ''),
    champions: Array.isArray(t.champions) ? t.champions : [],
  };

  traitList.push(traitObj);
  traitMap.set(id.toLowerCase(), traitObj);
  traitByNameMap.set(name.toLowerCase(), traitObj);
  if (enName) {
    traitByNameMap.set(enName.toLowerCase(), traitObj);
  }

  TRAIT_THRESHOLDS_MAP[name] = thresholds;
  TRAIT_THRESHOLDS_MAP[id] = thresholds;
  if (enName) {
    TRAIT_THRESHOLDS_MAP[enName] = thresholds;
    EMBLEM_TO_TRAIT_MAP[enName] = name;
    EMBLEM_TO_TRAIT_MAP[enName.replace(/\s+/g, '')] = name;
  }
  EMBLEM_TO_TRAIT_MAP[name] = name;
  EMBLEM_TO_TRAIT_MAP[id] = name;
  const cleanTid = id.replace(/^DA_/i, '').replace(/19$/i, '').replace(/_UniqueTrait$/i, '');
  if (cleanTid) {
    EMBLEM_TO_TRAIT_MAP[cleanTid] = name;
  }
});

// 3. Load Items from tft_set_19.json (Craftable, Emblems, Unique, Artifacts, Support, Radiant)
((set19Data as any).items || []).forEach((i: any) => {
  const id = String(i.id || '');
  const name = String(i.name || '');
  const enName = String(i.en_name || '');
  if (!id || !name) return;

  const itemObj: MasterItem = {
    id,
    name,
    en_name: enName,
    category: i.category || 'craftable',
    emblemTrait: i.emblemTrait || '',
    icon: String(i.icon || ''),
    desc: String(i.description || i.desc || ''),
  };

  itemList.push(itemObj);
  itemMap.set(id.toLowerCase(), itemObj);
  itemByNameMap.set(name.toLowerCase(), itemObj);
  if (enName) {
    itemByNameMap.set(enName.toLowerCase(), itemObj);
  }

  const cleanId = id.replace(/^DA_/i, '');
  if (cleanId && !itemMap.has(cleanId.toLowerCase())) {
    itemMap.set(cleanId.toLowerCase(), itemObj);
  }

  if (Array.isArray(i.aliases)) {
    i.aliases.forEach((al: string) => {
      if (al) {
        itemMap.set(al.toLowerCase(), itemObj);
      }
    });
  }

  if (itemObj.emblemTrait) {
    EMBLEM_TO_TRAIT_MAP[id] = itemObj.emblemTrait;
    EMBLEM_TO_TRAIT_MAP[name] = itemObj.emblemTrait;
    EMBLEM_TO_TRAIT_MAP[name.replace(/の紋章$/, '')] = itemObj.emblemTrait;
    if (enName) {
      EMBLEM_TO_TRAIT_MAP[enName] = itemObj.emblemTrait;
      EMBLEM_TO_TRAIT_MAP[enName.replace(/\s*Emblem$/i, '').trim()] = itemObj.emblemTrait;
    }
  }
});

// 4. Load Augments from tft_set_19.json (345 Set 19 Augments: Silver, Gold, Prismatic)
((set19Data as any).augments || []).forEach((a: any) => {
  const id = String(a.id || `TFT19_Augment_${a.name || ''}`);
  const name = String(a.name || '');
  const enName = String(a.en_name || '');
  if (!name) return;

  const augObj: MasterAugment = {
    id,
    name,
    en_name: enName,
    tier: String(a.tier || 'Gold'),
    icon: String(a.icon || ''),
    desc: String(a.description || a.desc || ''),
  };

  augmentList.push(augObj);
  augmentMap.set(id.toLowerCase(), augObj);
  augmentByNameMap.set(name.toLowerCase(), augObj);
  if (enName) {
    augmentByNameMap.set(enName.toLowerCase(), augObj);
  }
});

function cleanChampKey(raw: string): string {
  return raw
    .replace(/^(TFT\d+_|DA_\d+_|DA_|TFT_)/i, '')
    .replace(/(_AD|_AP|Small|Base)$/i, '')
    .replace(/19$/i, '')
    .trim();
}

export function getChampionIcon(idOrName?: string): string {
  if (!idOrName) return '';
  const raw = idOrName.trim();
  const lower = raw.toLowerCase();

  const exact = championMap.get(lower) || championByNameMap.get(lower);
  if (exact && exact.icon) return exact.icon;

  if (champIconMap[raw]) return champIconMap[raw];
  if (champIconMap[lower]) return champIconMap[lower];

  const cleaned = cleanChampKey(raw);
  const cleanedLower = cleaned.toLowerCase();
  const byClean = championMap.get(cleanedLower) || championByNameMap.get(cleanedLower);
  if (byClean && byClean.icon) return byClean.icon;

  if (champIconMap[cleaned]) return champIconMap[cleaned];
  if (champIconMap[cleanedLower]) return champIconMap[cleanedLower];

  return '';
}

export function getItemIcon(idOrName?: string): string {
  if (!idOrName) return '';
  const raw = idOrName.trim();
  const lower = raw.toLowerCase();

  const exact = itemMap.get(lower) || itemByNameMap.get(lower);
  if (exact && exact.icon) return exact.icon;

  if (itemIconMap[raw]) return itemIconMap[raw];
  if (itemIconMap[lower]) return itemIconMap[lower];

  const cleaned = raw
    .replace(/^TFT\d*_Item_/i, '')
    .replace(/^TFT_Item_/i, '')
    .replace(/^DA_/i, '')
    .trim();
  const cleanedLower = cleaned.toLowerCase();

  const byClean = itemMap.get(cleanedLower) || itemByNameMap.get(cleanedLower);
  if (byClean && byClean.icon) return byClean.icon;

  if (itemIconMap[cleaned]) return itemIconMap[cleaned];
  if (itemIconMap[cleanedLower]) return itemIconMap[cleanedLower];

  return '';
}

export function getAugmentIcon(idOrName?: string, tier?: string): string {
  if (idOrName) {
    const raw = idOrName.trim();
    const lower = raw.toLowerCase();
    const found = augmentMap.get(lower) || augmentByNameMap.get(lower);
    if (found && found.icon) return found.icon;
    if (itemIconMap[raw]) return itemIconMap[raw];
    if (itemIconMap[lower]) return itemIconMap[lower];
  }

  const tierLower = (tier || '').toLowerCase();
  if (tierLower.includes('silver') || tierLower.includes('1') || tierLower === 'i') {
    return 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/augments/hexcore/missing-t1.png';
  }
  if (tierLower.includes('prismatic') || tierLower.includes('3') || tierLower.includes('iii')) {
    return 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/augments/hexcore/missing-t3.png';
  }
  return 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/augments/hexcore/missing-t2.png';
}

export function getAugmentTier(idOrName?: string, tierInput?: string): AugmentTier {
  if (!idOrName && !tierInput) return 'gold';
  let t = (tierInput || '').toLowerCase();

  if (!t && idOrName) {
    const key = idOrName.toLowerCase();
    const found = augmentMap.get(key) || augmentByNameMap.get(key);
    if (found && found.tier) {
      t = found.tier.toLowerCase();
    }
  }

  if (
    t.includes('silver') ||
    t === '1' ||
    t === 'i' ||
    (idOrName && (idOrName.endsWith(' I') || idOrName.includes(' I ')))
  ) {
    return 'silver';
  }

  if (
    t.includes('prismatic') ||
    t.includes('rainbow') ||
    t === '3' ||
    t === 'iii' ||
    t.includes('虹') ||
    (idOrName && (idOrName.endsWith(' III') || idOrName.includes(' III ') || idOrName.includes('++')))
  ) {
    return 'prismatic';
  }

  return 'gold';
}

export function getAugmentTierStyle(idOrName?: string, tierInput?: string): AugmentTierStyle {
  const isEmblem = idOrName && (idOrName.includes('紋章') || idOrName.toLowerCase().includes('emblem'));

  if (isEmblem) {
    return {
      tier: 'prismatic',
      label: '紋章',
      badgeBg: 'bg-purple-600 text-purple-100 font-black border border-purple-400 shadow-xs',
      badgeText: 'text-purple-200',
      cardBorder: 'border-purple-400/90',
      cardBg: 'bg-gradient-to-r from-purple-950 via-slate-900 to-purple-950 hover:border-purple-300',
      cardText: 'text-purple-100 font-black',
      cardSelectedBorder: 'border-purple-400 ring-2 ring-purple-400/90',
      cardSelectedBg: 'bg-gradient-to-r from-purple-950 via-slate-900 to-purple-950',
      cardSelectedText: 'text-purple-100 font-black',
      glow: 'shadow-[0_0_14px_rgba(168,85,247,0.5)]'
    };
  }

  const tier = getAugmentTier(idOrName, tierInput);

  if (tier === 'silver') {
    return {
      tier: 'silver',
      label: 'SILVER',
      badgeBg: 'bg-gradient-to-r from-slate-200 via-slate-300 to-slate-200 text-slate-950 border border-slate-300 font-black shadow-xs',
      badgeText: 'text-slate-300',
      cardBorder: 'border-slate-400/80',
      cardBg: 'bg-slate-900 hover:bg-slate-850 hover:border-slate-300',
      cardText: 'text-slate-100 font-extrabold',
      cardSelectedBorder: 'border-slate-300 ring-2 ring-slate-300/80',
      cardSelectedBg: 'bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900',
      cardSelectedText: 'text-slate-100 font-black',
      glow: 'shadow-[0_0_10px_rgba(203,213,225,0.35)]'
    };
  }

  if (tier === 'prismatic') {
    return {
      tier: 'prismatic',
      label: '虹',
      badgeBg: 'bg-gradient-to-r from-purple-500 via-pink-500 via-emerald-400 to-cyan-400 text-white font-black shadow-[0_0_8px_rgba(236,72,153,0.6)]',
      badgeText: 'text-pink-300',
      cardBorder: 'border-pink-400/90',
      cardBg: 'bg-gradient-to-r from-purple-950 via-indigo-950 to-pink-950 hover:border-pink-300',
      cardText: 'text-pink-100 font-black',
      cardSelectedBorder: 'border-pink-400 ring-2 ring-pink-400',
      cardSelectedBg: 'bg-gradient-to-r from-purple-950 via-pink-950 to-purple-950',
      cardSelectedText: 'text-white font-black',
      glow: 'shadow-[0_0_16px_rgba(236,72,153,0.55)]'
    };
  }

  // Default: Gold
  return {
    tier: 'gold',
    label: 'GOLD',
    badgeBg: 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 border border-amber-300 font-black shadow-xs',
    badgeText: 'text-amber-300',
    cardBorder: 'border-amber-400',
    cardBg: 'bg-gradient-to-r from-amber-950 via-slate-900 to-amber-950 hover:border-amber-300',
    cardText: 'text-amber-200 font-black',
    cardSelectedBorder: 'border-amber-400 ring-2 ring-amber-400',
    cardSelectedBg: 'bg-gradient-to-r from-amber-950 via-slate-900 to-amber-950',
    cardSelectedText: 'text-amber-200 font-black',
    glow: 'shadow-[0_0_14px_rgba(245,158,11,0.45)]'
  };
}

export function getChampionUnlock(idOrName?: string): MasterChampionUnlock | undefined {
  if (!idOrName) return undefined;
  return getChampion(idOrName).unlock;
}

export function getChampionName(idOrName?: string): string {
  if (!idOrName) return '未知のユニット';
  const raw = idOrName.trim();
  const master = getChampion(raw);
  if (master && master.name && !master.name.startsWith('TFT') && !master.name.startsWith('DA_')) {
    return master.name;
  }
  return cleanChampKey(raw) || raw;
}

/**
 * チャンピオンIDまたは名前からSet 19マスタデータを高速取得
 */
export function getChampion(idOrName?: string): MasterChampion {
  if (!idOrName) {
    return { id: '', name: '未知のユニット', cost: 1, traits: [], icon: '' };
  }
  const raw = idOrName.trim();
  const lower = raw.toLowerCase();
  const cleaned = cleanChampKey(raw);
  const cleanedLower = cleaned.toLowerCase();

  // Exact match first (preserves DA_AkaliKDA19 vs DA_Akali_TrueDamage19)
  const found =
    championMap.get(lower) ||
    championByNameMap.get(lower) ||
    championMap.get(cleanedLower) ||
    championByNameMap.get(cleanedLower);

  if (found) {
    return found;
  }

  const fallbackIcon = getChampionIcon(raw);
  const cost = CHAMP_COST_MAP[raw] || CHAMP_COST_MAP[lower] || CHAMP_COST_MAP[cleanedLower] || 1;
  return {
    id: raw,
    name: cleaned || raw,
    cost,
    traits: [],
    icon: fallbackIcon
  };
}

/**
 * アイテムIDまたは英語名・内部IDから日本語名を高速取得
 */
export function getItemName(idOrName?: string): string {
  if (!idOrName) return '';
  const raw = idOrName.trim();
  const lowerRaw = raw.toLowerCase();
  const cleaned = raw
    .replace(/^TFT\d*_Item_/i, '')
    .replace(/^TFT_Item_/i, '')
    .replace(/^DA_/i, '')
    .trim();
  const lowerCleaned = cleaned.toLowerCase();

  const found =
    itemMap.get(lowerRaw) ||
    itemByNameMap.get(lowerRaw) ||
    itemMap.get(lowerCleaned) ||
    itemByNameMap.get(lowerCleaned);
  if (found && found.name) {
    return found.name;
  }

  if (itemNameJpMap[raw]) return itemNameJpMap[raw];
  if (itemNameJpMap[lowerRaw]) return itemNameJpMap[lowerRaw];
  if (itemNameJpMap[cleaned]) return itemNameJpMap[cleaned];
  if (itemNameJpMap[lowerCleaned]) return itemNameJpMap[lowerCleaned];

  return cleaned || raw;
}

/**
 * アイテムIDまたは名前からSet 19マスタデータを高速取得
 */
export function getItem(idOrName?: string): MasterItem {
  if (!idOrName) {
    return { id: '', name: '', icon: '' };
  }
  const raw = idOrName.trim();
  const lower = raw.toLowerCase();
  const cleaned = raw
    .replace(/^TFT\d*_Item_/i, '')
    .replace(/^TFT_Item_/i, '')
    .replace(/^DA_/i, '')
    .trim();
  const lowerCleaned = cleaned.toLowerCase();

  const found =
    itemMap.get(lower) ||
    itemByNameMap.get(lower) ||
    itemMap.get(lowerCleaned) ||
    itemByNameMap.get(lowerCleaned);

  if (found) {
    return found;
  }

  return {
    id: raw,
    name: getItemName(raw) || cleaned,
    icon: getItemIcon(raw)
  };
}

/**
 * オーグメントIDまたは名前からSet 19マスタデータを高速取得
 */
export function getAugment(idOrName?: string): MasterAugment {
  if (!idOrName) {
    return { id: '', name: '', icon: getAugmentIcon() };
  }
  const key = idOrName.toLowerCase();
  const found = augmentMap.get(key) || augmentByNameMap.get(key);
  if (found) {
    return {
      ...found,
      icon: found.icon || getAugmentIcon(idOrName, found.tier)
    };
  }

  return {
    id: idOrName,
    name: getItemName(idOrName) || idOrName,
    icon: getAugmentIcon(idOrName)
  };
}

/**
 * 特性（シナジー）IDまたは名前からSet 19マスタデータを高速取得
 */
export function getTrait(idOrName?: string): MasterTrait {
  if (!idOrName) {
    return { id: '', name: '', icon: '' };
  }
  const key = idOrName.toLowerCase();
  const found = traitMap.get(key) || traitByNameMap.get(key);
  if (found) return found;

  return {
    id: idOrName,
    name: idOrName,
    icon: ''
  };
}

/**
 * 有効なSet 19プレイ可能チャンピオン一覧を取得 (コスト順 1〜7 & あいうえお順)
 */
export function getAllChampions(): MasterChampion[] {
  const filtered = championList.filter(c => {
    if (c.cost > 7) return false;
    return !PVE_KEYWORDS.some(k => c.name.includes(k) || c.id.includes(k));
  });

  filtered.sort((a, b) => {
    if (a.cost !== b.cost) return a.cost - b.cost;
    return a.name.localeCompare(b.name, 'ja-JP');
  });

  return filtered;
}

/**
 * 有効なSet 19装備アイテム一覧を取得 (完成品→紋章→固有→アーティファクト→サポート→レディアント順)
 */
export function getAllItems(): MasterItem[] {
  return itemList.filter(i => Boolean(i.name));
}

/**
 * 有効なSet 19オーグメント一覧を取得 (シルバー→ゴールド→虹 順、かつ各レアリティ内であいうえお順)
 */
export function getAllAugments(): MasterAugment[] {
  const filtered = augmentList.filter(a => Boolean(a.name));

  const tierOrder: Record<AugmentTier, number> = {
    silver: 1,
    gold: 2,
    prismatic: 3
  };

  filtered.sort((a, b) => {
    const tierA = getAugmentTier(a.name, a.tier);
    const tierB = getAugmentTier(b.name, b.tier);
    const orderA = tierOrder[tierA];
    const orderB = tierOrder[tierB];

    if (orderA !== orderB) {
      return orderA - orderB;
    }
    return a.name.localeCompare(b.name, 'ja-JP');
  });

  return filtered;
}

/**
 * 有効なSet 19特性（シナジー）一覧を取得
 */
export function getAllTraits(): MasterTrait[] {
  return traitList.filter(t => Boolean(t.name));
}
