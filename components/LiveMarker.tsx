"use client";

/**
 * 地図の上の「現在地の点」と「向いている方角の扇」。
 *
 * ■ なぜ分けたか
 *   向き（方位磁針）は1秒に数十回届く。前はそのたびに案内画面
 *   （約3,000行）ごと組み直していたので、重いうえに矢印がカクついた。
 *   ここでは React の組み直しをせず、毎コマ SVG の値を直接書きかえる。
 *   動かすのはこの点と扇だけなので、指の操作にも割り込まない。
 *
 * ■ なめらかさ
 *   位置は1秒に1回ほどしか変わらないので、次の位置まで少しずつすべらせる。
 *   向きも、届いた値へ少しずつ回す（0度をまたぐときは近い回りで）。
 *   止まって落ち着いたら、コマを回すのをやめる（電池のため）。
 *
 * 位置と向きの計算そのものは lib/locate.ts。
 */

import { memo, useEffect, useRef } from "react";
import type { Map as MlMap } from "maplibre-gl";
import type { Position } from "geojson";
import { easeAngle, angleDelta, meters, type Locator } from "@/lib/locate";

/** 精度がこれ以下なら、現在地の点をはっきり出す */
const ACC_TRUST = 20;
/** 点が次の位置へすべる速さ（秒）。小さいほど速く追いつく */
const POS_TAU = 0.35;
/**
 * 扇が向きへ回る速さ（秒）。
 * 向きのならしと先回りは lib/locate.ts でしているので、ここは届いた値の間を埋めるだけ。
 * 大きいと、速く回したときに扇が遅れてついてくる（前は 0.07）。
 */
const HEAD_TAU = 0.025;
/** これより離れたら、すべらせずに飛ぶ（メートル） */
const JUMP_M = 40;

/** 扇の形。半分の開き spread（度）で、内側16px・外側44pxの扇 */
function fan(spread: number): string {
  const s = (spread * Math.PI) / 180;
  const p = (r: number, a: number) => `${(Math.sin(a) * r).toFixed(1)} ${(-Math.cos(a) * r).toFixed(1)}`;
  return `M ${p(16, -s)} L ${p(44, -s)} A 44 44 0 0 1 ${p(44, s)} L ${p(16, s)} A 16 16 0 0 0 ${p(16, -s)} Z`;
}

function LiveMarkerInner({ map, locator, hidden }: { map: MlMap | null; locator: Locator; hidden: boolean }) {
  const root = useRef<SVGGElement>(null);
  const ring = useRef<SVGCircleElement>(null);
  const dot = useRef<SVGCircleElement>(null);
  const beam = useRef<SVGGElement>(null);
  const beamPath = useRef<SVGPathElement>(null);

  useEffect(() => {
    const g = root.current;
    if (!map || !g) return;
    let raf = 0;
    let lastT = 0;
    let shown: Position | null = null;
    let shownH: number | null = null;
    /** 前のコマで受け取った向き。向きそのものがまだ動いているかを見る */
    let prevH: number | null = null;
    let spreadNow = -1;

    const hide = () => {
      g.style.display = "none";
      shown = null;
    };

    const frame = (now: number) => {
      raf = 0;
      const est = locator.estimate();
      if (hidden || !est) {
        hide();
        return;
      }
      const dt = Math.min(0.1, Math.max(0, (now - lastT) / 1000));
      lastT = now;

      // 位置：遠ければ飛ぶ、近ければすべらせる
      if (!shown || meters(shown, est.pos) > JUMP_M) {
        shown = est.pos;
      } else {
        const k = 1 - Math.exp(-dt / POS_TAU);
        shown = [shown[0] + (est.pos[0] - shown[0]) * k, shown[1] + (est.pos[1] - shown[1]) * k];
      }

      // 向き
      const h = locator.heading();
      if (h == null) shownH = null;
      else shownH = shownH == null ? h : easeAngle(shownH, h, 1 - Math.exp(-dt / HEAD_TAU));

      const q = map.project([shown[0], shown[1]]);
      const up = map.project([shown[0], shown[1] + est.accuracy / 111_320]);
      const cv = map.getCanvas();
      const r = Math.min(Math.abs(q.y - up.y), Math.hypot(cv.clientWidth, cv.clientHeight));

      g.style.display = "";
      g.setAttribute("transform", `translate(${q.x.toFixed(1)},${q.y.toFixed(1)})`);
      ring.current?.setAttribute("r", r.toFixed(1));
      dot.current?.setAttribute("opacity", est.rawAccuracy <= ACC_TRUST ? "1" : "0.55");

      const b = beam.current;
      if (b) {
        if (shownH == null) {
          b.style.display = "none";
        } else {
          b.style.display = "";
          b.setAttribute("transform", `rotate(${(shownH - map.getBearing()).toFixed(1)})`);
          const spread = Math.round(locator.headingSpread());
          if (spread !== spreadNow) {
            spreadNow = spread;
            beamPath.current?.setAttribute("d", fan(spread));
          }
        }
      }

      // まだ追いついていなければ、次のコマも動かす
      const posLeft = meters(shown, est.pos);
      const headLeft = h == null || shownH == null ? 0 : Math.abs(angleDelta(shownH, h));
      // 向きは合図が来なくても、寄せきるまで少しずつ動く（lib/locate.ts）。動いているうちは描き続ける
      const headMoving = h != null && prevH != null && Math.abs(angleDelta(prevH, h)) > 0.02;
      prevH = h;
      if (posLeft > 0.05 || headLeft > 0.3 || headMoving) raf = requestAnimationFrame(frame);
    };

    const kick = () => {
      if (raf) return;
      lastT = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const off = locator.subscribe(kick);
    const events = ["move", "zoom", "rotate", "resize"] as const;
    for (const ev of events) map.on(ev, kick);
    kick();
    return () => {
      off();
      for (const ev of events) map.off(ev, kick);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [map, locator, hidden]);

  return (
    <svg className="pointer-events-none absolute inset-0" style={{ zIndex: 5 }} width="100%" height="100%" aria-hidden="true">
      <g ref={root} style={{ display: "none" }}>
        {/* 誤差の円 */}
        <circle ref={ring} r={0} fill="#38bdf8" fillOpacity={0.12} />
        {/* 向いている方角。地図を回していても正しい方角を指すよう、地図の向きを差し引く */}
        <g ref={beam} style={{ display: "none" }}>
          <path ref={beamPath} fill="#38bdf8" opacity={0.28} />
          <path d="M 0 -20 L 7 -8 L 0 -11 L -7 -8 Z" fill="#38bdf8" stroke="#ffffff" strokeWidth={2} strokeLinejoin="round" />
        </g>
        <circle ref={dot} r={9} fill="#38bdf8" stroke="#ffffff" strokeWidth={3.5} />
      </g>
    </svg>
  );
}

const LiveMarker = memo(LiveMarkerInner);
export default LiveMarker;
