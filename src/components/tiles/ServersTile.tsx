import Tile from '../Tile'
import type { ServerStatus } from '../../data/types'

// my servers and sites, with a pulsing dot for each one that's up
export default function ServersTile({ servers }: { servers: ServerStatus[] }) {
  return (
    <Tile tone="teal" label="Servers">
      <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
        {servers.map((s, i) => (
          <li key={s.name} className="flex items-center gap-2.5">
            <span
              className={`size-[9px] rounded-full ${s.online ? 'pulse bg-on-teal' : 'border-2 border-on-teal'}`}
              style={{ animationDelay: `${i * 0.4}s` }}
            />
            <span className="flex-1">{s.name}</span>
            <span className="font-mono text-xs">{s.online ? s.detail : 'down'}</span>
          </li>
        ))}
      </ul>
    </Tile>
  )
}
