"""the rules that turn a model probability and news mood into a buy, hold or sell, and into paper orders"""

from dataclasses import dataclass

# the probability a stock goes up that's needed before the bot buys
THRESHOLD = 0.60
# headline mood this negative blocks a buy, and this negative forces a sell
SENTIMENT_VETO = -0.20
SENTIMENT_SELL = -0.50
# most of the paper account one stock can take, and how many stocks at once
MAX_POSITION = 0.10
MAX_POSITIONS = 10


# buy when the model is confident and the news isn't bad, sell when it flips or the news turns ugly
def decide(prob_up: float, sentiment: float | None, threshold: float = THRESHOLD) -> str:
    mood = sentiment or 0.0
    if prob_up <= 1 - threshold or mood <= SENTIMENT_SELL:
        return "sell"
    if prob_up >= threshold and mood > SENTIMENT_VETO:
        return "buy"
    return "hold"


# one plain sentence about the signal for the dashboard
def summarize(symbol: str, prob_up: float, sentiment: float | None, action: str, threshold: float = THRESHOLD) -> str:
    lean = "up" if prob_up >= 0.5 else "down"
    mood = "no headlines" if sentiment is None else ("positive headlines" if sentiment > 0.05 else "negative headlines" if sentiment < -0.05 else "mixed headlines")
    if action == "buy":
        return f"Model leans {lean} on {symbol} at {prob_up:.2f} with {mood}. Clears the {threshold:.2f} bar, so the bot buys."
    if action == "sell":
        return f"Model leans {lean} on {symbol} at {prob_up:.2f} with {mood}. The bot sells if it holds it."
    return f"Model leans {lean} on {symbol} at {prob_up:.2f} with {mood}. Below the {threshold:.2f} bar, so no trade."


@dataclass
class Order:
    symbol: str
    side: str
    notional: float | None = None
    close_all: bool = False


# the orders to send tonight given today's actions, what the bot holds, and its cash and equity
def plan_orders(actions: dict[str, str], held: set[str], cash: float, equity: float) -> list[Order]:
    orders: list[Order] = []
    # sells first so their cash counts toward the buys
    for symbol in sorted(held):
        if actions.get(symbol) == "sell":
            orders.append(Order(symbol, "sell", close_all=True))
    still_held = held - {o.symbol for o in orders}
    slots = MAX_POSITIONS - len(still_held)
    size = round(equity * MAX_POSITION, 2)
    for symbol in sorted(s for s, a in actions.items() if a == "buy" and s not in held):
        if slots <= 0 or cash < size or size < 1:
            break
        orders.append(Order(symbol, "buy", notional=size))
        cash -= size
        slots -= 1
    return orders
