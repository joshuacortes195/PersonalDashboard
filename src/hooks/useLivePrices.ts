import { useEffect, useState } from 'react'
import type { Holding } from '../data/types'

// keeps prices moving a little so the sample data feels live
// later this gets replaced by real quotes from a websocket
export function useLivePrices(holdings: Holding[], live: boolean, everyMs = 2200) {
  const [state, setState] = useState({ source: holdings, prices: holdings })

  // starts over when a new set of holdings shows up
  if (state.source !== holdings) setState({ source: holdings, prices: holdings })

  // nudges every price up or down by a tiny random amount
  useEffect(() => {
    if (!live) return
    const id = window.setInterval(() => {
      setState(s => ({
        ...s,
        prices: s.prices.map(h => ({ ...h, price: +(h.price + (Math.random() - 0.5) * h.price * 0.002).toFixed(2) })),
      }))
    }, everyMs)
    return () => window.clearInterval(id)
  }, [live, everyMs])

  return state.source === holdings ? state.prices : holdings
}
