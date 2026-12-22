import { Color, Vector3, Vector4 } from 'three';

// Local lamps, written into only the surfaces they reach. As three.js lights they would be compiled into
// every material on the car, which multiplied first-visit load time and cost frame rate everywhere.
const lamp = ([x, y, z, reach], color = '#fff', aim = null, cone = -1) => ({ at: new Vector4(x, y, z, reach), color: new Color(color), aim: aim ? new Vector4(...new Vector3(...aim).normalize(), cone) : new Vector4(0, -1, 0, -1), power: 0 });
const group = (decay, list) => ({ decay, list, uniforms: { uLampAt: { value: list.map((l) => l.at) }, uLampAim: { value: list.map((l) => l.aim) }, uLampColor: { value: list.map(() => new Vector3()) } } });

/** Cabin: ambient light behind the dash and along both doors, then a soft overhead fill. */
export const cabin = group('1.2', [lamp([0, 0.79, 1.12, 0.62]), lamp([0.5, 0.74, 0.35, 0.5]), lamp([-0.5, 0.74, 0.35, 0.5]), lamp([0, 1.13, 0.42, 1.0], '#ffe9cc')]);
/** Showroom: two headlight beams, then the warm wash at the foot of the concrete walls. */
export const hall = group('1.65', [lamp([0.55, 0.72, 2.45, 16], '#e9f1ff', [0.45, -1.12, 6.55], 0.913), lamp([-0.55, 0.72, 2.45, 16], '#e9f1ff', [-0.45, -1.12, 6.55], 0.913), lamp([9.4, 0.5, -2, 9], '#ffb06a'), lamp([-9.4, 0.5, -2, 9], '#ffb06a')]);

export const light = ({ list, uniforms }) => list.forEach((l, i) => uniforms.uLampColor.value[i].set(l.color.r, l.color.g, l.color.b).multiplyScalar(l.power));

/** Adds a group's lamps to a standard or physical material. */
export function addLamps(material, { decay, list, uniforms }) {
  const inner = material.onBeforeCompile, n = list.length;
  material.onBeforeCompile = (s, r) => {
    inner?.call(material, s, r);
    Object.assign(s.uniforms, uniforms);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec4 uLampAt[${n}], uLampAim[${n}]; uniform vec3 uLampColor[${n}];`)
      .replace('#include <lights_fragment_end>', `for (int i = 0; i < ${n}; i++) {
        vec3 toLamp = (viewMatrix * vec4(uLampAt[i].xyz, 1.0)).xyz + vViewPosition; float far = length(toLamp); toLamp /= far;
        float fall = pow(max(far, 0.05), -${decay}) * pow(clamp(1.0 - pow(far / uLampAt[i].w, 4.0), 0.0, 1.0), 2.0);
        fall *= uLampAim[i].w < 0.0 ? 1.0 : smoothstep(uLampAim[i].w, 1.0, dot(-toLamp, (viewMatrix * vec4(uLampAim[i].xyz, 0.0)).xyz));
        vec3 lampLight = uLampColor[i] * fall * max(0.0, dot(geometryNormal, toLamp));
        reflectedLight.directDiffuse += lampLight * BRDF_Lambert(material.diffuseContribution);
        float gloss = D_GGX(max(0.09, material.roughness * material.roughness), clamp(dot(geometryNormal, normalize(toLamp + geometryViewDir)), 0.0, 1.0));
        reflectedLight.directSpecular += lampLight * gloss * 0.25 * material.specularColorBlended;
      }\n#include <lights_fragment_end>`);
  };
  material.customProgramCacheKey = () => `lamps${n}${decay}${inner ?? ''}`;
}
