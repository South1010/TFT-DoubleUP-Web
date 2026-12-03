import {
  getChampion,
  getItem,
  getItemName,
  TRAIT_THRESHOLDS_MAP,
  EMBLEM_TO_TRAIT_MAP
} from './setMaster';

export interface ParsedTrait {
  name: string;
  count: number;
  minThreshold: number;
  nextThreshold: number;
  isActive: boolean;
  colorClass: string;
  bgClass: string;
  borderClass: string;
  badgeBg: string;
}

// 公式 Set 19 (TFTSet19 / Prismatic Tour) 特性ごとの発動閾値マップ (tft_set_19.json より自動構築)
const TRAIT_THRESHOLDS: { [key: string]: number[] } = {
  ...TRAIT_THRESHOLDS_MAP,
};

const MAP_EMBLEM_TO_TRAIT: { [key: string]: string } = {
  ...EMBLEM_TO_TRAIT_MAP,
};

function resolveTraitName(rawName: string): string {
  if (!rawName) return '';
  if (MAP_EMBLEM_TO_TRAIT[rawName]) return MAP_EMBLEM_TO_TRAIT[rawName];
  const lower = rawName.toLowerCase();
  const matchedKey = Object.keys(MAP_EMBLEM_TO_TRAIT).find((k) => k.toLowerCase() === lower);
  return matchedKey ? MAP_EMBLEM_TO_TRAIT[matchedKey] : rawName;
}

export function parseTraitsSummary(traitsSummary?: string): ParsedTrait[] {
  if (!traitsSummary) return [];

  const rawParts = traitsSummary.split(',').map((s) => s.trim()).filter(Boolean);

  return rawParts.map((part) => {
    const match = part.match(/^(\d+)\s+(.+)$/);
    if (match) {
      const count = parseInt(match[1], 10);
      const rawName = match[2];
      const name = resolveTraitName(rawName);
      const thresholds = TRAIT_THRESHOLDS[name] || TRAIT_THRESHOLDS[rawName] || [2, 4];
      const minThreshold = thresholds[0];
      const nextThreshold = thresholds.find(t => t > count) || thresholds[thresholds.length - 1];

      let colorClass = 'text-sky-900 font-bold';
      let bgClass = 'bg-sky-100/90';
      let borderClass = 'border-sky-300';
      let badgeBg = 'bg-sky-500 text-white font-bold';

      if (count >= 5) {
        colorClass = 'text-amber-900 font-extrabold';
        bgClass = 'bg-amber-100';
        borderClass = 'border-amber-300 shadow-sm';
        badgeBg = 'bg-amber-500 text-white font-black';
      } else if (count >= 4) {
        colorClass = 'text-purple-900 font-bold';
        bgClass = 'bg-purple-100';
        borderClass = 'border-purple-300';
        badgeBg = 'bg-purple-600 text-white font-black';
      } else if (count >= minThreshold) {
        colorClass = 'text-sky-900 font-bold';
        bgClass = 'bg-sky-100/90';
        borderClass = 'border-sky-300';
        badgeBg = 'bg-sky-500 text-white font-bold';
      } else {
        colorClass = 'text-slate-600 font-medium';
        bgClass = 'bg-slate-100';
        borderClass = 'border-slate-200';
        badgeBg = 'bg-slate-200 text-slate-600 font-bold';
      }

      return {
        name,
        count,
        minThreshold,
        nextThreshold,
        isActive: count >= minThreshold,
        colorClass,
        bgClass,
        borderClass,
        badgeBg
      };
    }

    const rawName = part;
    const name = resolveTraitName(rawName);
    const thresholds = TRAIT_THRESHOLDS[name] || [1];
    const minThreshold = thresholds[0];

    return {
      name,
      count: 1,
      minThreshold,
      nextThreshold: thresholds[thresholds.length - 1],
      isActive: true,
      colorClass: 'text-amber-900 font-bold',
      bgClass: 'bg-amber-100',
      borderClass: 'border-amber-300',
      badgeBg: 'bg-amber-500 text-white font-black',
    };
  });
}

export interface UnitDetailWithTraits {
  id: string;
  name?: string;
  cost?: number;
  icon?: string;
  role?: string;
  row?: number;
  col?: number;
  star?: number;
  traits?: string[];
  items?: any[];
}

export function calculateAllTeamTraits(unitsDetail?: UnitDetailWithTraits[], traitsSummary?: string) {
  const traitCounts: { [key: string]: number } = {};

  // ユニット一覧から全特性を集計
  if (unitsDetail && unitsDetail.length > 0) {
    unitsDetail.forEach((u) => {
      // チャンピオン固有特性の取得（u.traitsになければsetMasterより自動補充）
      const champMaster = getChampion(u.id || u.name);
      const uTraits = (u.traits && u.traits.length > 0) ? u.traits : (champMaster.traits || []);

      uTraits.forEach((t) => {
        if (t) {
          const mappedName = resolveTraitName(t);
          traitCounts[mappedName] = (traitCounts[mappedName] || 0) + 1;
        }
      });

      // 装備アイテムの「紋章」による特性+1を加算
      (u.items || []).forEach((item) => {
        const itemId = typeof item === 'string' ? item : String(item?.id || '');
        const itemName = typeof item === 'string' ? '' : String(item?.name || '');
        const masterItem = getItem(itemId || itemName);
        if (masterItem && masterItem.emblemTrait) {
          traitCounts[masterItem.emblemTrait] = (traitCounts[masterItem.emblemTrait] || 0) + 1;
          return;
        }

        const rawName = itemName || getItemName(itemId) || itemId || '';
        if (rawName.includes('紋章') || rawName.toLowerCase().includes('emblem')) {
          const rawEmblemName = rawName
            .replace(/の紋章$/, '')
            .replace(/ 紋章$/, '')
            .replace(/ Emblem$/i, '')
            .replace(/^DA_\d*_?Emblem/i, '')
            .replace(/^DA_/i, '')
            .replace(/^TFT\d*_Item_/i, '')
            .replace(/19_Emblem$/i, '')
            .replace(/Emblem$/i, '')
            .replace(/19$/i, '')
            .trim();

          const mappedTrait = resolveTraitName(rawEmblemName) || resolveTraitName(rawName);
          if (mappedTrait) {
            traitCounts[mappedTrait] = (traitCounts[mappedTrait] || 0) + 1;
          }
        }
      });
    });
  }

  // もし unitsDetail にデータがない、または集計結果が空の場合は traitsSummary より解析
  if (Object.keys(traitCounts).length === 0 && traitsSummary) {
    const parsed = parseTraitsSummary(traitsSummary);
    parsed.forEach((t) => {
      traitCounts[t.name] = t.count;
    });
  }

  const activeTraits: ParsedTrait[] = [];
  const inactiveTraits: ParsedTrait[] = [];

  Object.entries(traitCounts).forEach(([name, count]) => {
    const thresholds = TRAIT_THRESHOLDS[name] || [2, 4];
    const minThreshold = thresholds[0];
    const nextThreshold = thresholds.find(t => t > count) || thresholds[thresholds.length - 1];
    const isActive = count >= minThreshold;

    if (isActive) {
      let colorClass = 'text-sky-900 font-bold';
      let bgClass = 'bg-sky-100/90';
      let borderClass = 'border-sky-300';
      let badgeBg = 'bg-sky-500 text-white font-bold';

      if (count >= 5) {
        colorClass = 'text-amber-900 font-extrabold';
        bgClass = 'bg-amber-100';
        borderClass = 'border-amber-300 shadow-sm';
        badgeBg = 'bg-amber-500 text-white font-black';
      } else if (count >= 4) {
        colorClass = 'text-purple-900 font-bold';
        bgClass = 'bg-purple-100';
        borderClass = 'border-purple-300';
        badgeBg = 'bg-purple-600 text-white font-black';
      }

      activeTraits.push({
        name,
        count,
        minThreshold,
        nextThreshold,
        isActive: true,
        colorClass,
        bgClass,
        borderClass,
        badgeBg
      });
    } else {
      inactiveTraits.push({
        name,
        count,
        minThreshold,
        nextThreshold,
        isActive: false,
        colorClass: 'text-slate-500 font-medium',
        bgClass: 'bg-slate-100',
        borderClass: 'border-slate-200',
        badgeBg: 'bg-slate-200 text-slate-600 font-bold'
      });
    }
  });

  // アクティブを数が多い順、非アクティブも数が多い順にソート
  activeTraits.sort((a, b) => b.count - a.count);
  inactiveTraits.sort((a, b) => b.count - a.count);

  return { activeTraits, inactiveTraits, totalTraitsCount: activeTraits.length + inactiveTraits.length };
}
