import type {
  Exchange,
  Market,
  MarketCategory,
  MarketSort,
} from "@/modules/edge/markets";
import { formatPrice, formatVolume, getCategories } from "@/modules/edge/markets";

type FilterState = {
  exchange: Exchange;
  category: MarketCategory | null;
  sort: MarketSort;
  minVolume: number;
  query: string;
};

function edgeHref(state: FilterState): string {
  const params = new URLSearchParams();
  params.set("exchange", state.exchange);
  if (state.category) params.set("category", state.category);
  if (state.sort !== "volume_desc") params.set("sort", state.sort);
  if (state.minVolume > 0) params.set("minVolume", String(state.minVolume));
  if (state.query.trim()) params.set("q", state.query.trim());
  return `/edge?${params.toString()}`;
}

function CategoryFilters({
  active,
  state,
}: {
  active: MarketCategory | null;
  state: FilterState;
}) {
  const categories = getCategories();
  return (
    <div className="category-filters">
      <a
        href={edgeHref({ ...state, category: null })}
        className={`category-pill${!active ? " active" : ""}`}
      >
        All
      </a>
      {categories.map((cat) => (
        <a
          key={cat}
          href={edgeHref({ ...state, category: cat })}
          className={`category-pill${active === cat ? " active" : ""}`}
        >
          {cat}
        </a>
      ))}
    </div>
  );
}

function MarketsControls({ state }: { state: FilterState }) {
  return (
    <form method="get" className="category-filters" style={{ marginTop: 8 }}>
      <input type="hidden" name="exchange" value={state.exchange} />
      {state.category && <input type="hidden" name="category" value={state.category} />}

      <select name="sort" defaultValue={state.sort} className="category-pill">
        <option value="volume_desc">Sort: Volume (High)</option>
        <option value="volume_asc">Sort: Volume (Low)</option>
        <option value="end_soon">Sort: Ending Soon</option>
        <option value="end_late">Sort: Ending Later</option>
        <option value="yes_desc">Sort: Yes Price (High)</option>
        <option value="yes_asc">Sort: Yes Price (Low)</option>
      </select>

      <select
        name="minVolume"
        defaultValue={String(state.minVolume)}
        className="category-pill"
      >
        <option value="0">Volume: All</option>
        <option value="100000">Volume: $100K+</option>
        <option value="1000000">Volume: $1M+</option>
        <option value="5000000">Volume: $5M+</option>
        <option value="10000000">Volume: $10M+</option>
      </select>

      <input
        name="q"
        defaultValue={state.query}
        placeholder="Search market/event"
        className="category-pill"
        style={{ minWidth: 180 }}
      />

      <button type="submit" className="category-pill active">
        Apply
      </button>

      <a href={`/edge?exchange=${state.exchange}`} className="category-pill">
        Clear
      </a>
    </form>
  );
}

export function MarketsTable({
  markets,
  activeCategory,
  activeExchange,
  activeSort,
  minVolume,
  query,
}: {
  markets: Market[];
  activeCategory: MarketCategory | null;
  activeExchange: Exchange;
  activeSort: MarketSort;
  minVolume: number;
  query: string;
}) {
  const state: FilterState = {
    exchange: activeExchange,
    category: activeCategory,
    sort: activeSort,
    minVolume,
    query,
  };

  return (
    <div className="markets-panel">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Markets</h2>
          <p className="panel-subtitle">{markets.length} active markets</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span className="status-dot live" />
          <span style={{ fontSize: 12, color: "var(--good)" }}>
            {activeExchange === "polymarket" ? "Live Polymarket" : "Live"}
          </span>
        </div>
      </div>

      <CategoryFilters active={activeCategory} state={state} />
      <MarketsControls state={state} />

      <table className="markets-table">
        <thead>
          <tr>
            <th>Market</th>
            <th className="right">Yes</th>
            <th className="right">No</th>
            <th className="right">Volume</th>
            <th>Exchange</th>
          </tr>
        </thead>
        <tbody>
          {markets.map((m) => (
            <tr key={m.id} style={{ cursor: "pointer" }}>
              <td>
                <a
                  href={m.externalUrl ?? `/edge/market/${m.id}`}
                  className="market-name"
                  target={m.externalUrl ? "_blank" : undefined}
                  rel={m.externalUrl ? "noreferrer" : undefined}
                >
                  {m.title}
                </a>
                <span className="market-event">{m.event}</span>
              </td>
              <td className="right">
                <span className="price-yes">{formatPrice(m.yesPrice)}</span>
              </td>
              <td className="right">
                <span className="price-no">{formatPrice(m.noPrice)}</span>
              </td>
              <td className="right">
                <span className="volume-cell">{formatVolume(m.volume)}</span>
              </td>
              <td>
                <span className={`exchange-tag ${m.exchange === "kalshi" ? "kalshi" : "poly"}`}>
                  {m.exchange === "kalshi" ? "Kalshi" : "Poly"}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {markets.length === 0 && (
        <p style={{ textAlign: "center", padding: 40, color: "var(--muted)" }}>
          No markets found for this filter.
        </p>
      )}
    </div>
  );
}
