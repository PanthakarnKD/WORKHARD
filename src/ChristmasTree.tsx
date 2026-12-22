export default function ChristmasTree() {
  return (
    <svg className="christmas-tree" viewBox="0 0 340 170" aria-hidden="true">
      <ellipse cx="170" cy="151" rx="150" ry="13" fill="#d3e7f4" />
      <path d="M12 150q48-23 94-8 62-22 130-7 49-11 92 15z" fill="#f8fcff" />
      <rect x="163" y="125" width="14" height="25" rx="3" fill="#9c6a4b" />
      <path
        d="M170 22l-37 48 14-2-34 39 18-4-29 35q68 16 136 0l-29-35 18 4-34-39 14 2z"
        fill="#348667"
      />
      <path
        d="M170 27l-25 37 14-4-27 37 17-5-23 34q44 12 88 0l-22-34 17 5-27-37 13 4z"
        fill="#48a77e"
      />
      <path
        d="M142 70q28 15 57 0m-70 33q41 18 82 0m-94 27q52 17 105 0"
        fill="none"
        stroke="#f4ce72"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {[
        [153, 64, '#e96c68'],
        [182, 77, '#91c8ff'],
        [158, 91, '#f1b94f'],
        [188, 102, '#e96c68'],
        [143, 116, '#91c8ff'],
        [174, 122, '#e96c68'],
        [200, 127, '#f1b94f'],
      ].map(([x, y, c]) => (
        <circle
          key={String(x)}
          cx={Number(x)}
          cy={Number(y)}
          r="4.5"
          fill={String(c)}
          stroke="#fff1cf"
          strokeWidth="1"
        />
      ))}
      <path
        d="m170 4 4 9 10 1-8 6 3 10-9-6-9 6 3-10-8-6 10-1z"
        fill="#f4c451"
        stroke="#d79a32"
        strokeWidth="1.5"
      />
      <g>
        <rect x="65" y="122" width="37" height="27" rx="4" fill="#e57670" />
        <path d="M81 122v27m-16-18h37" stroke="#ffe3a0" strokeWidth="5" />
        <path
          d="M82 122q-20-15-12-16 8-2 12 16 5-18 12-15 8 4-12 15"
          fill="#f1b957"
        />
        <rect x="235" y="130" width="30" height="20" rx="3" fill="#73a9e4" />
        <path d="M249 130v20m-14-13h30" stroke="#f9d88c" strokeWidth="4" />
      </g>
    </svg>
  )
}
