import { For } from "solid-js";

const TOP = 24;
const BOTTOM = 390;
const MAX_MARKS = 24;

/** A test tube with one mark per todo, filled to the number done. */
export default function Vial(props: {
  done: number;
  total: number;
  mouth: (el: SVGElement) => void;
  surface: (el: SVGElement) => void;
}) {
  const share = () => (props.total === 0 ? 0 : props.done / props.total);
  // A little is always left in the bottom, so an empty vial still reads as one.
  const level = () => BOTTOM - 14 - share() * (BOTTOM - 14 - TOP);
  // Past 24 the marks would run together, so the tube goes unmarked.
  const marks = () =>
    props.total > MAX_MARKS
      ? []
      : Array.from(
          { length: props.total },
          (_, i) => BOTTOM - 14 - ((i + 1) / props.total) * (BOTTOM - 14 - TOP),
        );

  return (
    <svg class="vial" viewBox="0 0 120 412" aria-hidden="true">
      <defs>
        <clipPath id="tube">
          <path d="M24 12V354a36 36 0 0 0 72 0V12Z" />
        </clipPath>
      </defs>
      <g clip-path="url(#tube)">
        <g class="liquid" style={{ transform: `translateY(${level()}px)` }}>
          <path class="wave back" d="M-120 0q30-9 60 0t60 0t60 0t60 0t60 0t60 0V420H-120Z" />
          <path class="wave" d="M-120 4q30 9 60 0t60 0t60 0t60 0t60 0t60 0V420H-120Z" />
          <rect ref={props.surface} x="24" y="0" width="72" height="2" fill="none" />
        </g>
      </g>
      <path class="glass" d="M24 14V354a36 36 0 0 0 72 0V14" />
      <path class="glass lip" ref={props.mouth} d="M14 10H106" />
      <path class="shine" d="M36 40V330" />
      <For each={marks()}>{(y) => <path class="mark" d={`M96 ${y}h-14`} />}</For>
      <path
        class="spill"
        classList={{ full: props.total > 0 && props.done === props.total }}
        d="M68 10C71 3 108 2 113 8c3 4 1 12 0 20l-1 60a5.5 5.5 0 1 1-10 0l1-58c0-8-6-8-7-2l-1 22a4 4 0 1 1-8 0l1-26c-1-8-16-6-20-14Z"
      />
    </svg>
  );
}
