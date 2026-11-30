// Pitch Contour Graph Component
// Renders User Pitch Contour vs Reference Native Tone Pitch Curve

import React from "react";

export default function PitchContourGraph({
  userContour = [0.5, 0.5, 0.5, 0.5, 0.5],
  targetContour = [1.0, 1.0, 1.0, 1.0, 1.0],
  toneName = "Thanh 1",
  charName = "好",
  height = 140
}) {
  const width = 300;
  const paddingX = 40;
  const paddingY = 24;
  const plotWidth = width - paddingX * 2;
  const plotHeight = height - paddingY * 2;

  // Convert normalized [0, 1] points to SVG coordinates
  const getCoordinates = (contour) => {
    const points = [];
    for (let i = 0; i < contour.length; i++) {
      const x = paddingX + (i / (contour.length - 1)) * plotWidth;
      const y = paddingY + (1 - contour[i]) * plotHeight;
      points.push({ x, y });
    }
    return points;
  };

  const targetCoords = getCoordinates(targetContour);
  const userCoords = getCoordinates(userContour);

  const makePath = (coords) => {
    if (coords.length === 0) return "";
    let d = `M ${coords[0].x} ${coords[0].y}`;
    for (let i = 1; i < coords.length; i++) {
      d += ` L ${coords[i].x} ${coords[i].y}`;
    }
    return d;
  };

  return (
    <div className="flex flex-col items-center bg-black/30 p-3 rounded-2xl border border-white/5">
      <div className="flex items-center justify-between w-full px-2 mb-1 text-xs">
        <span className="font-semibold text-slate-300">
          Cao độ âm thanh f₀: <span className="text-purple-300">"{charName}"</span> ({toneName})
        </span>
        <div className="flex items-center gap-3 text-[11px]">
          <span className="flex items-center gap-1 text-blue-400">
            <span className="w-2.5 h-0.5 bg-blue-400 rounded-full" /> Giọng chuẩn
          </span>
          <span className="flex items-center gap-1 text-purple-400">
            <span className="w-2.5 h-0.5 bg-purple-400 rounded-full" /> Giọng của bạn
          </span>
        </div>
      </div>

      <svg width={width} height={height} className="overflow-visible">
        {/* Horizontal Tone Grid Levels (5 high, 3 mid, 1 low) */}
        {[1.0, 0.75, 0.5, 0.25, 0.0].map((level, idx) => {
          const y = paddingY + level * plotHeight;
          const toneLevelNum = 5 - idx;
          return (
            <g key={idx}>
              <line
                x1={paddingX}
                y1={y}
                x2={width - paddingX}
                y2={y}
                stroke="rgba(255, 255, 255, 0.1)"
                strokeDasharray={idx % 2 === 1 ? "3 3" : ""}
              />
              <text
                x={paddingX - 10}
                y={y + 4}
                fill="rgba(148, 163, 184, 0.7)"
                fontSize="10"
                textAnchor="end"
                fontFamily="sans-serif"
              >
                {toneLevelNum}
              </text>
            </g>
          );
        })}

        {/* Reference Standard Pitch Curve (Blue) */}
        <path
          d={makePath(targetCoords)}
          fill="none"
          stroke="#60a5fa"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="drop-shadow-[0_0_8px_rgba(96,165,250,0.6)]"
        />

        {/* Target Dots */}
        {targetCoords.map((pt, i) => (
          <circle key={`t-${i}`} cx={pt.x} cy={pt.y} r="3" fill="#3b82f6" />
        ))}

        {/* User Measured Pitch Curve (Purple/Magenta) */}
        <path
          d={makePath(userCoords)}
          fill="none"
          stroke="#c084fc"
          strokeWidth="2.5"
          strokeDasharray="4 2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="drop-shadow-[0_0_8px_rgba(192,132,252,0.8)]"
        />

        {/* User Dots */}
        {userCoords.map((pt, i) => (
          <circle key={`u-${i}`} cx={pt.x} cy={pt.y} r="3.5" fill="#a855f7" />
        ))}
      </svg>
    </div>
  );
}
