/** Spell suppression: lớp phòng thủ chỉ chặn sát thương phép, không chặn đòn đánh.
 *  Gieo riêng cho từng cú trúng. Nguồn: poedb.tw/us/Spell_suppression, phần wiki. */
export const SPELL_SUPPRESSION = {
  /** "40% of Damage from Suppressed Hits and Ailments they inflict is prevented".
   *  Nguồn: file game 3.30.0.9.2, stat_translations. Phần wiki của poedb còn ghi một nửa, là số cũ. */
  prevented: 0.4,
};

/** Mod bản đồ cho quái khả năng suppress. Nguồn: file game 3.30.0.9.2, mods, `MapUberModMonsterSuppress`.
 *  Đây là bậc cao nhất, chỉ ra trên nhóm bản đồ khó nhất (Abomination, Citadel, Fortress, Ziggurat, Nightmare).
 *  Đã bỏ các bậc thấp hơn: 30% ở bản đồ cấp thấp, 45% ở cấp giữa, 60% ở cấp 11–16. */
export const OPPRESSIVE = {
  name: 'Oppressive',
  text: 'Monsters have +100% chance to Suppress Spell Damage',
  chance: 100,
};
