// the floor of headquarters, seen at an angle with the lights mostly off. plain shapes, laid out like the overview page
const ROOMS = [
  { span: 'col-span-2', light: 'var(--gold)' },
  { span: 'col-span-1', light: '' },
  { span: 'col-span-1', light: '' },
  { span: 'col-span-2', light: 'var(--blue)' },
  { span: 'col-span-1', light: 'var(--violet)' },
  { span: 'col-span-1', light: '' },
  { span: 'col-span-1', light: 'var(--teal)' },
  { span: 'col-span-1', light: '' },
  { span: 'col-span-2', light: 'var(--coral)' },
]

// sits behind the logo on the lock screen and in the opening
export default function Rooms() {
  return (
    <div data-floor aria-hidden="true" className="floor">
      <div data-plane className="floor-plane">
        {ROOMS.map((room, i) => (
          <span key={i} data-room className={`floor-room ${room.span}`} style={room.light ? ({ '--light': room.light } as React.CSSProperties) : undefined}>
            {room.light && <span data-lamp className="floor-lamp" />}
          </span>
        ))}
      </div>
    </div>
  )
}
