import * as T from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

// Estimate local occlusion from paired depth samples. Opposite taps cancel
// the depth gradient along flat walls, with a range limit at silhouettes.
export function ambientPass(renderer, camera) {
  const target = new T.WebGLRenderTarget(1, 1, {
    samples: 4,
    type: T.HalfFloatType,
    depthTexture: new T.DepthTexture(1, 1),
  });
  const material = new T.ShaderMaterial({
    uniforms: {
      source: { value: target.texture },
      depthMap: { value: target.depthTexture },
      pixel: { value: new T.Vector2() },
      near: { value: camera.near },
      far: { value: camera.far },
      focal: { value: 1 },
    },
    vertexShader: `varying vec2 st;
    void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `uniform sampler2D source, depthMap;
    uniform vec2 pixel;
    uniform float near,far,focal;
    varying vec2 st;
    float depth(vec2 pt){return (near*far)/(far-texture2D(depthMap,pt).x*(far-near));}
    float horizon(vec2 pt,float center,float radius){
      float d=center-depth(pt);
      return clamp((d-.002)/radius,-1.,1.)*(1.-smoothstep(.07,.54,abs(d)));
    }
    void main(){
      vec4 base=texture2D(source,st);
      float z=depth(st);
      float occ=0.;
      if(z<far-.5){
        vec2 dir=vec2(.88,.475);
        for(int j=0;j<10;j++){
          float r=.021+float(j)*.022;
          vec2 uv=dir*pixel*max(1.2,focal*r/z);
          occ+=max(0.,horizon(st+uv,z,r)+horizon(st-uv,z,r));
          dir=mat2(.3624,-.932,.932,.3624)*dir;
        }
      }
      gl_FragColor=vec4(base.rgb/max(.001,base.a)*exp(-occ*.118),base.a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb*=base.a;
    }`,
    depthTest: false,
    depthWrite: false,
    blending: T.NoBlending,
  });
  const quad = new FullScreenQuad(material),
    size = new T.Vector2();
  return {
    draw(scene, enabled) {
      if (!enabled) {
        renderer.render(scene, camera);
        return;
      }
      renderer.getDrawingBufferSize(size);
      target.setSize(size.x, size.y);
      material.uniforms.pixel.value.set(1 / size.x, 1 / size.y);
      material.uniforms.focal.value = size.y * 0.5 * camera.projectionMatrix.elements[5];
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      quad.render(renderer);
    },
    dispose() {
      quad.dispose();
      material.dispose();
      target.dispose();
    },
  };
}
