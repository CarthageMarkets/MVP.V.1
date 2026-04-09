import type { Market, MarketCategory } from "@/modules/edge/markets";
import { formatPrice, formatVolume, getCategories } from "@/modules/edge/markets";

function CategoryFilters({ active }: { active: MarketCategory | null }) {
  const categories = getCategories();
  return (
    <div className="category-filters">
      <a
        href="?category="
        className={`category-pill${!active ? " active" : ""}`}
      >
        All
      </a>
      {categories.map((cat) => (
        <a
          key={cat}
          href={`?category=${cat}`}
          className={`category-pill${active === cat ? " active" : ""}`}
        >
          {cat}
        </a>
      ))}
    </div>
  );
}

export function MarketsTable({
  markets,
  activeCategory,
}: {
  markets: Market[];
  activeCategory: MarketCategory | null;
}) {
  return (
    <div className="markets-panel">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Markets</h2>
          <p className="panel-subtitle">{markets.length} active markets</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span className="status-dot live" />
          <span style={{ fontSize: 12, color: "var(--good)" }}>Live</span>
        </div>
      </div>

      <CategoryFilters active={activeCategory} />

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
                <a href={`/edge/market/${m.id}`} className="market-name">{m.title}</a>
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
