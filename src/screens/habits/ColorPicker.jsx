import { HABIT_COLORS } from './habitUtils'

// Small swatch grid for choosing a habit color.
function ColorPicker({ selected, onSelect }) {
  return (
    <div className="absolute right-0 top-12 z-10 bg-popover rounded-xl shadow-2xl border border-border p-3 grid grid-cols-5 gap-2 w-44">
      {HABIT_COLORS.map((color) => (
        <button
          key={color}
          onClick={() => onSelect(color)}
          className={`w-6 h-6 rounded-full transition hover:scale-110 ${
            selected === color ? 'ring-2 ring-offset-2 ring-offset-popover ring-white/60' : ''
          }`}
          style={{ backgroundColor: color }}
          aria-label={`Set color ${color}`}
        />
      ))}
    </div>
  )
}

export default ColorPicker
