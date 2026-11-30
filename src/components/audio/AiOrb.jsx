// Interactive 3D Fluid AI Orb Component
// Inspired by the cosmic nebula sphere with audio-reactive fluid dynamics

import React, { useRef, useEffect } from "react";

export default function AiOrb({
  state = "idle", // "idle" | "listening" | "thinking" | "speaking"
  audioLevel = 0, // 0.0 to 1.0 (mic or TTS amplitude)
  size = 240,
  onClick
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let animationFrameId;
    let time = 0;

    // Set high-DPI resolution
    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const centerX = size / 2;
    const centerY = size / 2;
    const baseRadius = size * 0.32;

    // Star particles distributed strictly in a circular aura (no square edges)
    const particles = Array.from({ length: 24 }, () => {
      const rad = Math.random() * (baseRadius * 0.8) + baseRadius * 0.3;
      const ang = Math.random() * Math.PI * 2;
      return {
        x: centerX + Math.cos(ang) * rad,
        y: centerY + Math.sin(ang) * rad,
        size: Math.random() * 1.8 + 0.5,
        alpha: Math.random() * 0.6 + 0.2,
        speed: Math.random() * 0.02 + 0.005,
        angle: ang
      };
    });

    const render = () => {
      time += 0.03;
      ctx.clearRect(0, 0, size, size);

      // Determine state multipliers
      let speedMult = 1.0;
      let pulseAmp = 0;
      let auraAlpha = 0.4;

      if (state === "listening") {
        speedMult = 2.0;
        pulseAmp = audioLevel * 14;
        auraAlpha = 0.7 + audioLevel * 0.3;
      } else if (state === "thinking") {
        speedMult = 3.5;
        pulseAmp = Math.sin(time * 6) * 5;
        auraAlpha = 0.6;
      } else if (state === "speaking") {
        speedMult = 2.4;
        pulseAmp = (Math.sin(time * 5) * 0.5 + 0.5) * 10 + audioLevel * 8;
        auraAlpha = 0.8;
      } else {
        // Idle gentle breathing
        speedMult = 0.9;
        pulseAmp = Math.sin(time * 1.5) * 3;
        auraAlpha = 0.35;
      }

      const currentRadius = baseRadius + pulseAmp;

      // Master circular clip: Ensures 100% circular rendering with zero square boundaries
      ctx.save();
      ctx.beginPath();
      ctx.arc(centerX, centerY, centerX * 0.92, 0, Math.PI * 2);
      ctx.clip();

      // 1. Draw cosmic background stars/dust
      particles.forEach(p => {
        p.angle += p.speed * speedMult;
        const dist = Math.sin(time * 0.5 + p.angle) * 5;
        ctx.fillStyle = `rgba(196, 181, 253, ${p.alpha * auraAlpha})`;
        ctx.beginPath();
        ctx.arc(p.x + Math.cos(p.angle) * dist, p.y + Math.sin(p.angle) * dist, p.size, 0, Math.PI * 2);
        ctx.fill();
      });

      // 2. Atmospheric Outer Glow Aura (Fades smoothly to 0 before canvas boundary)
      const glowMax = Math.min(centerX * 0.88, currentRadius * 1.3);
      const outerGlow = ctx.createRadialGradient(
        centerX, centerY, currentRadius * 0.7,
        centerX, centerY, glowMax
      );
      if (state === "listening") {
        outerGlow.addColorStop(0, `rgba(59, 130, 246, ${auraAlpha * 0.7})`);
        outerGlow.addColorStop(0.6, `rgba(139, 92, 246, ${auraAlpha * 0.3})`);
        outerGlow.addColorStop(1, "rgba(99, 102, 241, 0)");
      } else if (state === "speaking") {
        outerGlow.addColorStop(0, `rgba(168, 85, 247, ${auraAlpha * 0.8})`);
        outerGlow.addColorStop(0.6, `rgba(59, 130, 246, ${auraAlpha * 0.35})`);
        outerGlow.addColorStop(1, "rgba(147, 51, 234, 0)");
      } else {
        outerGlow.addColorStop(0, `rgba(139, 92, 246, ${auraAlpha * 0.5})`);
        outerGlow.addColorStop(0.6, `rgba(59, 130, 246, ${auraAlpha * 0.2})`);
        outerGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
      }

      ctx.fillStyle = outerGlow;
      ctx.beginPath();
      ctx.arc(centerX, centerY, glowMax, 0, Math.PI * 2);
      ctx.fill();

      // 3. Fluid Deformed Base Orb
      ctx.save();
      ctx.beginPath();
      const points = 36;
      for (let i = 0; i <= points; i++) {
        const theta = (i / points) * Math.PI * 2;
        // Wavy organic fluid offset
        const wave1 = Math.sin(theta * 3 + time * speedMult) * (3 + pulseAmp * 0.2);
        const wave2 = Math.cos(theta * 5 - time * speedMult * 1.2) * (2 + pulseAmp * 0.15);
        const r = currentRadius + wave1 + wave2;
        const x = centerX + Math.cos(theta) * r;
        const y = centerY + Math.sin(theta) * r;
        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.closePath();
      ctx.clip();

      // Base internal sphere gradient
      const sphereGrad = ctx.createRadialGradient(
        centerX - currentRadius * 0.35,
        centerY - currentRadius * 0.35,
        currentRadius * 0.1,
        centerX,
        centerY,
        currentRadius
      );
      sphereGrad.addColorStop(0, "#c084fc");
      sphereGrad.addColorStop(0.3, "#6366f1");
      sphereGrad.addColorStop(0.65, "#3b82f6");
      sphereGrad.addColorStop(0.88, "#1e1b4b");
      sphereGrad.addColorStop(1, "#09090b");

      ctx.fillStyle = sphereGrad;
      ctx.fillRect(0, 0, size, size);

      // Swirling internal fluid chromatic swirls
      for (let layer = 0; layer < 3; layer++) {
        const rot = time * speedMult * (layer % 2 === 0 ? 0.6 : -0.8) + (layer * Math.PI) / 3;
        const swirlGrad = ctx.createLinearGradient(
          centerX + Math.cos(rot) * currentRadius,
          centerY + Math.sin(rot) * currentRadius,
          centerX - Math.cos(rot) * currentRadius,
          centerY - Math.sin(rot) * currentRadius
        );
        swirlGrad.addColorStop(0, "rgba(6, 182, 212, 0.45)");
        swirlGrad.addColorStop(0.5, "rgba(236, 72, 153, 0.4)");
        swirlGrad.addColorStop(1, "rgba(139, 92, 246, 0.3)");

        ctx.fillStyle = swirlGrad;
        ctx.beginPath();
        ctx.arc(
          centerX + Math.cos(rot) * currentRadius * 0.2,
          centerY + Math.sin(rot) * currentRadius * 0.2,
          currentRadius * 0.85,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }

      // Specular highlight on top-left rim
      const highlight = ctx.createRadialGradient(
        centerX - currentRadius * 0.4,
        centerY - currentRadius * 0.4,
        currentRadius * 0.02,
        centerX - currentRadius * 0.4,
        centerY - currentRadius * 0.4,
        currentRadius * 0.45
      );
      highlight.addColorStop(0, "rgba(255, 255, 255, 0.85)");
      highlight.addColorStop(0.4, "rgba(255, 255, 255, 0.25)");
      highlight.addColorStop(1, "rgba(255, 255, 255, 0)");

      ctx.fillStyle = highlight;
      ctx.beginPath();
      ctx.arc(
        centerX - currentRadius * 0.4,
        centerY - currentRadius * 0.4,
        currentRadius * 0.45,
        0,
        Math.PI * 2
      );
      ctx.fill();

      ctx.restore();

      // 4. Luminous rim light circle around sphere
      ctx.save();
      ctx.beginPath();
      ctx.arc(centerX, centerY, currentRadius, 0, Math.PI * 2);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = state === "listening"
        ? "rgba(147, 197, 253, 0.7)"
        : state === "speaking"
        ? "rgba(216, 180, 254, 0.8)"
        : "rgba(167, 139, 250, 0.45)";
      ctx.shadowColor = "rgba(167, 139, 250, 0.8)";
      ctx.shadowBlur = 12;
      ctx.stroke();
      ctx.restore();

      // End master circular clip
      ctx.restore();

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [state, audioLevel, size]);

  return (
    <div 
      className="relative flex items-center justify-center cursor-pointer select-none transition-transform active:scale-95 rounded-full overflow-hidden"
      onClick={onClick}
      style={{ width: size, height: size }}
    >
      <canvas 
        ref={canvasRef} 
        style={{ width: size, height: size }}
        className="pointer-events-none rounded-full"
      />
    </div>
  );
}
