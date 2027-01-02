/** Skin của Ethereal Knives. Chỉ đổi hình, không đổi chỉ số. Tên và mô tả như trên cửa hàng của game.
 *  Nguồn: ảnh chủ dự án đưa và poedb.tw/us/Ethereal_Knives (mục Microtransactions, đủ 4 skin). */
export const SKINS = [
  { id: 'standard', name: 'Ethereal Knives (mặc định)', about: '' },
  { id: 'stars', name: 'Ethereal Stars Effect', about: 'Replaces the standard knife effects on an Ethereal Knives gem with spinning, black throwing stars.' },
  { id: 'ebony', name: 'Ebony Ethereal Knives Effect', about: 'Replaces the standard knife effects on an Ethereal Knives gem with black throwing knives.' },
  { id: 'sawblade', name: 'Sawblade Ethereal Knives Effect', about: 'Replaces the standard effect on an Ethereal Knives gem with a sawblade version.' },
  { id: 'illusionist', name: 'Illusionist Ethereal Knives Effect', about: 'Replaces the standard effect on an Ethereal Knives gem with an illusionist version.' },
] as const;

export type SkinId = (typeof SKINS)[number]['id'];
