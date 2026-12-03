import os
import json
import re
from app.config import CDRAGON_ASSET_BASE


class CDragonMaster:
    def __init__(self):
        self.champions = {}
        self.unique_champions = []
        self.items = {}
        self.unique_items = []
        self.augments = {}
        self.traits = {}
        self.load_master()

    def _format_url(self, path: str) -> str:
        if not path:
            return ""
        if path.startswith("http://") or path.startswith("https://"):
            return path
        p = path.lower()
        for ext in [".dds", ".tex"]:
            if p.endswith(ext):
                p = p[:-len(ext)] + ".png"
                break
        return f"{CDRAGON_ASSET_BASE}{p.lstrip('/')}"

    def load_master(self):
        try:
            possible_paths = [
                os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../frontend/tft_set_19.json")),
                os.path.abspath(os.path.join(os.path.dirname(__file__), "../../tft_set_19.json")),
                "c:/TFT-DoubleUP-Web/frontend/tft_set_19.json",
            ]

            master_path = None
            for p in possible_paths:
                if os.path.exists(p):
                    master_path = p
                    break

            if not master_path:
                print("Warning: tft_set_19.json not found in any expected path.")
                return

            with open(master_path, "r", encoding="utf-8") as f:
                master_data = json.load(f)

            self.champions = {}
            self.unique_champions = []
            self.items = {}
            self.unique_items = []
            self.augments = {}
            self.traits = {}

            # 1. Champions (Set 19 Prismatic Tour マスタ: 1〜5コスト + 7コスト計94体)
            for c in master_data.get("champions", []):
                cid = c.get("id", "")
                cname = c.get("name", "")
                en_name = c.get("en_name", "")
                cost = int(c.get("cost", 1))
                if not cid or not cname or cost > 7:
                    continue

                champ_obj = {
                    "id": cid,
                    "name": cname,
                    "en_name": en_name,
                    "cost": cost,
                    "icon": self._format_url(c.get("icon", "")),
                    "traits": c.get("traits", []),
                    "unlock": c.get("unlock"),
                }
                self.unique_champions.append(champ_obj)

                # Store under primary official ID and common lookup keys
                self.champions[cid] = champ_obj
                self.champions[cid.lower()] = champ_obj
                self.champions[cname] = champ_obj
                self.champions[cname.lower()] = champ_obj
                if en_name:
                    self.champions[en_name] = champ_obj
                    self.champions[en_name.lower()] = champ_obj
                    self.champions[f"TFT19_{en_name}"] = champ_obj
                    self.champions[f"DA_19_{en_name}"] = champ_obj
                self.champions[f"TFT19_{cname}"] = champ_obj

                # Clean alias (only if not colliding with another variant like Akali K/DA vs True Damage)
                clean_key = re.sub(r"^(DA_19_|DA_|TFT19_)", "", cid, flags=re.IGNORECASE)
                clean_key = re.sub(r"19$", "", clean_key)
                if clean_key and clean_key not in self.champions:
                    self.champions[clean_key] = champ_obj
                    self.champions[clean_key.lower()] = champ_obj

            # 2. Traits (Set 19 マスタ: origins, classes, unique)
            traits_raw = []
            t_dict = master_data.get("traits", {})
            if isinstance(t_dict, dict):
                traits_raw.extend(t_dict.get("origins", []))
                traits_raw.extend(t_dict.get("classes", []))
                traits_raw.extend(t_dict.get("unique", []))
            elif isinstance(t_dict, list):
                traits_raw.extend(t_dict)

            for t in traits_raw:
                tid = t.get("id") or f"TFT19_Trait_{t.get('name', '')}"
                tname = t.get("name", "")
                if not tname:
                    continue
                trait_obj = {
                    "id": tid,
                    "name": tname,
                    "en_name": t.get("en_name", ""),
                    "icon": self._format_url(t.get("icon", "")),
                    "description": t.get("description", ""),
                    "thresholds": t.get("thresholds", [2, 4]),
                }
                self.traits[tid] = trait_obj
                self.traits[tname] = trait_obj

            # 3. Augments (Set 19 マスタ: Silver / Gold / Prismatic)
            for a in master_data.get("augments", []):
                aid = a.get("id") or f"TFT19_Augment_{a.get('name', '')}"
                aname = a.get("name", "")
                if not aname:
                    continue
                self.augments[aid] = {
                    "id": aid,
                    "name": aname,
                    "en_name": a.get("en_name", ""),
                    "tier": a.get("tier", "Gold"),
                    "icon": self._format_url(a.get("icon", "")),
                    "desc": a.get("description", ""),
                }

            # 4. Items (Set 19 装備アイテム: 完成品・紋章・固有・アーティファクト・サポート・レディアント)
            for item in master_data.get("items", []):
                iid = item.get("id", "")
                iname = item.get("name", "")
                if not iid or not iname:
                    continue
                item_obj = {
                    "id": iid,
                    "name": iname,
                    "en_name": item.get("en_name", ""),
                    "category": item.get("category", "craftable"),
                    "emblemTrait": item.get("emblemTrait", ""),
                    "icon": self._format_url(item.get("icon", "")),
                    "desc": item.get("description", ""),
                }
                self.unique_items.append(item_obj)
                self.items[iid] = item_obj
                self.items[iid.lower()] = item_obj
                self.items[iname] = item_obj
                for alias in item.get("aliases", []):
                    if alias:
                        self.items[alias] = item_obj
                        self.items[alias.lower()] = item_obj

            print(
                f"CDragonMaster loaded from tft_set_19.json "
                f"({len(self.unique_champions)} champions, {len(self.unique_items)} items, "
                f"{len(self.augments)} augments, {len(traits_raw)} traits)."
            )

        except Exception as e:
            print(f"Failed to load tft_set_19.json: {e}")


cdragon = CDragonMaster()
