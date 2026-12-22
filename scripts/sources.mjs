// Third-party source files (see ASSETS.md). Downloaded once into .cache-src/, never shipped as-is.
import fs from 'node:fs';
const PH = 'https://dl.polyhaven.org/file/ph-assets';
const URLS = {
  'CarConcept.glb': 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/CarConcept/glTF-Binary/CarConcept.glb',
  'sunset.hdr': `${PH}/HDRIs/hdr/2k/belfast_sunset_puresky_2k.hdr`,
  'leather_nor.jpg': `${PH}/Textures/jpg/1k/leather_white/leather_white_nor_gl_1k.jpg`,
  'walnut.jpg': `${PH}/Textures/jpg/1k/smoked_walnut_veneer/smoked_walnut_veneer_diff_1k.jpg`,
  'concrete.jpg': `${PH}/Textures/jpg/1k/concrete_wall_008/concrete_wall_008_diff_1k.jpg`,
  'concrete_nor.jpg': `${PH}/Textures/jpg/1k/concrete_wall_008/concrete_wall_008_nor_gl_1k.jpg`,
};
export async function source(name) {
  const file = `.cache-src/${name}`;
  if (!fs.existsSync(file)) {
    const r = await fetch(URLS[name]);
    if (!r.ok) throw new Error(`${name}: HTTP ${r.status}`);
    fs.mkdirSync('.cache-src', { recursive: true });
    fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
  }
  return file;
}
