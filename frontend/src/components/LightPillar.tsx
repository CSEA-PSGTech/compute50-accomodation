import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';

/*
  Compute 50 — "Molten Silk" animated background (WebGL).
  Drop-in replacement: same export + prop names, so every existing usage keeps
  working. Renders a slow, domain-warped fractal flow — layered fbm silk with
  drifting gold/honey/copper light pooled over a warm cream base, plus a faint
  iridescent sheen and fine grain. Tuned for the light theme: rich and alive,
  never dark or busy. Full-screen orthographic quad + fragment shader, with a
  premium CSS-gradient fallback if WebGL is unavailable.
*/
interface LightPillarProps {
  topColor?: string;
  bottomColor?: string;
  intensity?: number;
  rotationSpeed?: number;
  interactive?: boolean;
  className?: string;
  glowAmount?: number;
  pillarWidth?: number;
  pillarHeight?: number;
  noiseIntensity?: number;
  mixBlendMode?: React.CSSProperties['mixBlendMode'];
  pillarRotation?: number;
}

const toVec3 = (hex: string): THREE.Vector3 => {
  const c = new THREE.Color(hex);
  return new THREE.Vector3(c.r, c.g, c.b);
};

const LightPillar: React.FC<LightPillarProps> = ({
  topColor = '#F6C564',
  bottomColor = '#F6B68A',
  intensity = 1.0,
  rotationSpeed = 1.0,
  interactive = false,
  className = '',
  noiseIntensity = 1.0,
  mixBlendMode = 'normal',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const materialRef = useRef<THREE.ShaderMaterial | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.OrthographicCamera | null>(null);
  const geometryRef = useRef<THREE.PlaneGeometry | null>(null);
  const mouseRef = useRef<THREE.Vector2>(new THREE.Vector2(0.5, 0.5));
  const mouseTargetRef = useRef<THREE.Vector2>(new THREE.Vector2(0.5, 0.5));
  const timeRef = useRef<number>(0);
  const [webGLSupported, setWebGLSupported] = useState<boolean>(true);

  useEffect(() => {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (!gl) setWebGLSupported(false);
  }, []);

  useEffect(() => {
    if (!containerRef.current || !webGLSupported) return;
    const container = containerRef.current;
    const width = container.clientWidth || 1;
    const height = container.clientHeight || 1;

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    cameraRef.current = camera;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance', depth: false, stencil: false });
    } catch {
      setWebGLSupported(false);
      return;
    }
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const vertexShader = `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position, 1.0); }
    `;

    const fragmentShader = `
      precision highp float;
      uniform float uTime;
      uniform vec2  uResolution;
      uniform vec2  uMouse;
      uniform float uIntensity;
      uniform float uNoise;
      uniform vec3  uColA;   // honey
      uniform vec3  uColB;   // gold (topColor)
      uniform vec3  uColC;   // copper / peach (bottomColor)
      uniform vec3  uColD;   // pale champagne highlight
      uniform vec3  uBase;   // warm cream
      varying vec2 vUv;

      float hash(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }

      float noise(vec2 p){
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash(i), b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0)), d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      // fractal brownian motion — layered octaves of value noise
      float fbm(vec2 p){
        float v = 0.0, amp = 0.55;
        mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
        for (int i = 0; i < 5; i++){
          v += amp * noise(p);
          p = m * p;
          amp *= 0.5;
        }
        return v;
      }

      float bloom(vec2 uv, vec2 c, float r){
        float d = length(uv - c);
        return exp(-(d * d) / (2.0 * r * r));
      }

      void main(){
        vec2 uv = vUv;
        float aspect = uResolution.x / uResolution.y;
        vec2 p = vec2((uv.x - 0.5) * aspect + 0.5, uv.y);
        float t = uTime * 0.09;

        // ---- domain warping: fold the field through itself twice for silk flow
        vec2 q = vec2(fbm(p * 1.6 + vec2(0.0, t)),
                      fbm(p * 1.6 + vec2(5.2, -t) + 1.7));
        vec2 r = vec2(fbm(p * 1.6 + 2.0 * q + vec2(1.7 - t * 0.6, 9.2)),
                      fbm(p * 1.6 + 2.0 * q + vec2(8.3, 2.8 + t * 0.5)));
        float f = fbm(p * 1.6 + 3.0 * r + uMouse * 0.25);
        f = clamp(f * 1.15, 0.0, 1.0);

        // ---- paint the warped field with a warm gold ramp over cream
        vec3 col = uBase;
        col = mix(col, uColA, smoothstep(0.18, 0.75, f) * 0.80);           // honey pools
        col = mix(col, uColB, smoothstep(0.42, 0.95, f) * 0.72);           // gold cores
        col = mix(col, uColC, smoothstep(0.55, 0.10, length(r)) * 0.42);   // copper drift in the folds
        col = mix(col, uColD, smoothstep(0.80, 1.0, f) * 0.55);            // champagne highlights

        // ---- two slow light pools add depth and a focal glow
        vec2 a1 = vec2(0.30, 0.34) + 0.14 * vec2(sin(t * 0.7), cos(t * 0.5)) + uMouse * 0.05;
        vec2 a2 = vec2(0.78, 0.68) + 0.15 * vec2(cos(t * 0.45 + 1.0), sin(t * 0.6 + 2.0));
        float gp = aspect;
        col = mix(col, uColB, bloom(vec2((uv.x - a1.x) * gp, uv.y - a1.y) + a1, a1, 0.34) * 0.22);
        col = mix(col, uColD, bloom(vec2((uv.x - a2.x) * gp, uv.y - a2.y) + a2, a2, 0.40) * 0.20);

        // ---- faint iridescent satin sheen riding the flow
        float band = sin((uv.x * 1.4 + uv.y * 2.2 + f * 3.0) * 3.14159 + t * 1.6) * 0.5 + 0.5;
        col += (band - 0.5) * 0.028 * vec3(1.0, 0.86, 0.6);

        // ---- vignette gently back to cream so content stays readable
        float vig = smoothstep(1.25, 0.25, length((uv - 0.5) * vec2(aspect, 1.0)));
        col = mix(uBase, col, vig * 0.90 + 0.10);

        // ---- fine animated grain to kill banding
        float gr = hash(gl_FragCoord.xy + fract(uTime) * 57.0) - 0.5;
        col += gr * 0.012 * uNoise;

        col = mix(uBase, col, clamp(uIntensity, 0.0, 1.5));
        gl_FragColor = vec4(col, 1.0);
      }
    `;

    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uResolution: { value: new THREE.Vector2(width, height) },
        uMouse: { value: mouseRef.current },
        uIntensity: { value: intensity },
        uNoise: { value: noiseIntensity },
        uColA: { value: toVec3('#F7DCA3') },   // honey
        uColB: { value: toVec3(topColor) },     // gold
        uColC: { value: toVec3(bottomColor) },  // copper / peach
        uColD: { value: toVec3('#FFF4DC') },    // champagne highlight
        uBase: { value: toVec3('#FFFCF6') },    // warm cream
      },
      transparent: true,
      depthWrite: false,
      depthTest: false,
    });
    materialRef.current = material;

    const geometry = new THREE.PlaneGeometry(2, 2);
    geometryRef.current = geometry;
    scene.add(new THREE.Mesh(geometry, material));

    let mouseThrottle = 0;
    const handleMouseMove = (e: MouseEvent) => {
      if (!interactive) return;
      const now = performance.now();
      if (now - mouseThrottle < 16) return;
      mouseThrottle = now;
      const rect = container.getBoundingClientRect();
      mouseTargetRef.current.set((e.clientX - rect.left) / rect.width, 1 - (e.clientY - rect.top) / rect.height);
    };
    if (interactive) window.addEventListener('mousemove', handleMouseMove, { passive: true });

    let last = performance.now();
    const animate = (now: number) => {
      if (!materialRef.current || !rendererRef.current || !sceneRef.current || !cameraRef.current) return;
      const dt = Math.min(now - last, 50);
      last = now;
      timeRef.current += dt * 0.001 * rotationSpeed;
      // ease the mouse toward its target so interaction feels fluid, not twitchy
      if (interactive) {
        mouseRef.current.x += (mouseTargetRef.current.x - mouseRef.current.x) * 0.045;
        mouseRef.current.y += (mouseTargetRef.current.y - mouseRef.current.y) * 0.045;
      }
      materialRef.current.uniforms.uTime.value = timeRef.current;
      rendererRef.current.render(sceneRef.current, cameraRef.current);
      rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);

    let resizeT: number | null = null;
    const handleResize = () => {
      if (resizeT) clearTimeout(resizeT);
      resizeT = window.setTimeout(() => {
        if (!rendererRef.current || !materialRef.current || !containerRef.current) return;
        const w = containerRef.current.clientWidth, h = containerRef.current.clientHeight;
        rendererRef.current.setSize(w, h);
        materialRef.current.uniforms.uResolution.value.set(w, h);
      }, 150);
    };
    window.addEventListener('resize', handleResize, { passive: true });

    return () => {
      window.removeEventListener('resize', handleResize);
      if (interactive) window.removeEventListener('mousemove', handleMouseMove);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (rendererRef.current) {
        rendererRef.current.dispose();
        rendererRef.current.forceContextLoss();
        if (container.contains(rendererRef.current.domElement)) container.removeChild(rendererRef.current.domElement);
      }
      materialRef.current?.dispose();
      geometryRef.current?.dispose();
      rendererRef.current = null; materialRef.current = null; sceneRef.current = null; cameraRef.current = null; geometryRef.current = null; rafRef.current = null;
    };
  }, [topColor, bottomColor, intensity, rotationSpeed, interactive, noiseIntensity, webGLSupported]);

  if (!webGLSupported) {
    // premium CSS fallback — a warm flowing gold gradient, never a blank/error box
    return (
      <div
        className={`pointer-events-none w-full h-full absolute top-0 left-0 overflow-hidden ${className}`}
        style={{ mixBlendMode }}
        aria-hidden
      >
        <div
          className="absolute inset-[-25%] blur-3xl animate-[auroraDrift_26s_ease-in-out_infinite]"
          style={{
            background:
              'radial-gradient(38% 38% at 24% 30%, rgba(246,197,100,0.55), transparent 70%),' +
              'radial-gradient(44% 44% at 80% 66%, rgba(240,160,96,0.42), transparent 70%),' +
              'radial-gradient(42% 42% at 60% 18%, rgba(255,244,220,0.7), transparent 72%),' +
              'radial-gradient(50% 50% at 42% 82%, rgba(247,220,163,0.5), transparent 74%),' +
              'linear-gradient(180deg, #FFFCF6, #FBF3E4)',
          }}
        />
      </div>
    );
  }

  return <div ref={containerRef} className={`pointer-events-none w-full h-full absolute top-0 left-0 ${className}`} style={{ mixBlendMode }} aria-hidden />;
};

export default LightPillar;