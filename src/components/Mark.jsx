// The DA monogram: a D, an A, and the A's crossbar is a blinking cursor.
// --cut is the colour of the two cut-outs, so they contrast with the mark itself.
export default function Mark({ className = '' }) {
  return (
    <svg className={`mark ${className}`} viewBox="0 0 214 100" aria-hidden="true">
      <g className="mark-d">
        <path fill="currentColor" d="M0 0H50a50 50 0 0 1 0 100H0Z" />
        <rect x="26" y="38" width="24" height="24" />
      </g>
      <g className="mark-a">
        <path fill="currentColor" d="M162 0l52 100H110Z" />
        <rect className="mark-cursor" x="150" y="64" width="24" height="13" />
      </g>
    </svg>
  )
}
