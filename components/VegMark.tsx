/** The Indian food-label mark: a green dot for vegetarian, brown for non-vegetarian. */
export function VegMark({ veg }: { veg: boolean }) {
  const c = veg ? "#2f7d4f" : "#8a3a1c";
  return (
    <span role="img" aria-label={veg ? "Vegetarian" : "Non-vegetarian"} className="grid size-3 flex-none place-items-center border-[1.5px]" style={{ borderColor: c }}>
      <span className="size-[5px] rounded-full" style={{ background: c }} />
    </span>
  );
}
