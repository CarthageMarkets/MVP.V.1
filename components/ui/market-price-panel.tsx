"use client";

import { useMemo, useState } from "react";
import { formatPrice, formatVolume, type Market } from "@/modules/edge/markets";
import type { PricePoint } from "@/modules/edge/market-detail";

type Timeframe = "1W" | "1M" | "ALL";
type Side = "yes" | "no";

type SeriesPoint = {
  timestamp: string;
  price: number;
  volume: number;
};

function clamp(value: number, min = 0, max = 1): number {
  return Math.max(min, Math.min(max, value));
}

function formatChange(change: number): string {
  const cents = Math.abs(change * 100);
  const sign = change >= 0 ? "+" : "-";
  return `${sign}${cents.toFixed(1)}¢`;
}

function labelForDate(timestamp: string): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return timestamp;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function toSeries(history: PricePoint[], side: Side): SeriesPoint[] {
  return history.map((point) => ({
    timestamp: point.timestamp,
    price: side === "yes" ? point.yesPrice : 1 - point.yesPrice,
    volume: point.volume,
  }));
}

function applyTimeframe(series: SeriesPoint[], timeframe: Timeframe): SeriesPoint[] {
  if (timeframe === "ALL") return series;
  if (timeframe === "1M") return series.slice(-30);
  return series.slice(-7);
}

export function MarketPricePanel({
  market,
  priceHistory,
}: {
  market: Market;
  priceHistory: PricePoint[];
}) {
  const [timeframe, setTimeframe] = useState<Timeframe>("1M");
  const [side, setSide] = useState<Side>("yes");

  const series = useMemo(() => applyTimeframe(toSeries(priceHistory, side), timeframe), [priceHistory, side, timeframe]);

  const chart = useMemo(() => {
    if (series.length === 0) {
      return {
        points: [],
        areaPath: "",
        linePath: "",
        min: 0,
        max: 1,
      };
    }

    const width = 760;
    const height = 260;
    const paddingX = 16;
    const paddingY = 24;

    const min = Math.min(...series.map((point) => point.price));
    const max = Math.max(...series.map((point) => point.price));
    const range = max - min || 0.001;

    const points = series.map((point, index) => {
      const x = series.length === 1
        ? width / 2
        : paddingX + (index / (series.length - 1)) * (width - paddingX * 2);
      const y = height - paddingY - ((point.price - min) / range) * (height - paddingY * 2);
      return { ...point, x, y };
    });

    const linePath = points
      .map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(2)} ${point.y.toFixed(2)}`)
      .join(" ");

    const first = points[0];
    const last = points[points.length - 1];
    const areaPath = `${linePath} L ${last.x.toFixed(2)} ${(height - paddingY).toFixed(2)} L ${first.x.toFixed(2)} ${(height - paddingY).toFixed(2)} Z`;

    return { points, areaPath, linePath, min, max };
  }, [series]);

  const stats = useMemo(() => {
    if (series.length === 0) {
      return {
        current: 0,
        change: 0,
        high: 0,
        low: 0,
        avgVolume: 0,
        bid: 0,
        ask: 0,
        spread: 0,
      };
    }

    const current = series[series.length - 1].price;
    const start = series[0].price;
    const change = current - start;
    const high = Math.max(...series.map((point) => point.price));
    const low = Math.min(...series.map((point) => point.price));
    const avgVolume = series.reduce((sum, point) => sum + point.volume, 0) / series.length;

    const estimatedSpread = Math.max(0.002, Math.min(0.03, (high - low) * 0.12));
    const bid = clamp(current - estimatedSpread / 2);
    const ask = clamp(current + estimatedSpread / 2);

    return {
      current,
      change,
      high,
      low,
      avgVolume,
      bid,
      ask,
      spread: ask - bid,
    };
  }, [series]);

  const isUp = stats.change >= 0;
  const yLabels = [chart.max, (chart.max + chart.min) / 2, chart.min];

  const xLabelIndexes = Array.from(new Set([
    0,
    Math.floor((chart.points.length - 1) / 3),
    Math.floor((2 * (chart.points.length - 1)) / 3),
    chart.points.length - 1,
  ])).filter((index) => index >= 0 && index < chart.points.length);

  return (
    <section className="pro-market-chart">
      <div className="pro-market-chart-head">
        <div>
          <p className="pro-market-chart-kicker">Price history</p>
          <h2 className="pro-market-chart-title">
            {side.toUpperCase()} probability {formatPrice(stats.current)}
          </h2>
          <p className={`pro-market-chart-change ${isUp ? "up" : "down"}`}>
            {formatChange(stats.change)} in selected window
          </p>
        </div>

        <div className="pro-market-chart-controls">
          <div className="pro-market-side-toggle">
            <button
              className={side === "yes" ? "active yes" : ""}
              onClick={() => setSide("yes")}
              type="button"
            >
              YES
            </button>
            <button
              className={side === "no" ? "active no" : ""}
              onClick={() => setSide("no")}
              type="button"
            >
              NO
            </button>
          </div>

          <div className="pro-market-timeframes">
            {(["1W", "1M", "ALL"] as const).map((value) => (
              <button
                key={value}
                type="button"
                className={timeframe === value ? "active" : ""}
                onClick={() => setTimeframe(value)}
              >
                {value}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="pro-market-chart-frame">
        <div className="pro-market-y-axis">
          {yLabels.map((value) => (
            <span key={value}>{formatPrice(value)}</span>
          ))}
        </div>

        <div className="pro-market-canvas-wrap">
          <svg viewBox="0 0 760 260" className="pro-market-canvas" role="img" aria-label="Probability chart">
            <defs>
              <linearGradient id="marketAreaFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={side === "yes" ? "#00d26a" : "#ef4444"} stopOpacity="0.38" />
                <stop offset="100%" stopColor={side === "yes" ? "#00d26a" : "#ef4444"} stopOpacity="0.04" />
              </linearGradient>
            </defs>

            <line x1="0" y1="24" x2="760" y2="24" className="pro-grid-line" />
            <line x1="0" y1="130" x2="760" y2="130" className="pro-grid-line" />
            <line x1="0" y1="236" x2="760" y2="236" className="pro-grid-line" />

            {chart.areaPath && <path d={chart.areaPath} fill="url(#marketAreaFill)" />}
            {chart.linePath && (
              <path
                d={chart.linePath}
                fill="none"
                stroke={side === "yes" ? "#00d26a" : "#ef4444"}
                strokeWidth="3"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            )}

            {chart.points.map((point, index) => {
              const isLast = index === chart.points.length - 1;
              return (
                <circle
                  key={`${point.timestamp}-${index}`}
                  cx={point.x}
                  cy={point.y}
                  r={isLast ? 4.8 : 2.2}
                  fill={side === "yes" ? "#00d26a" : "#ef4444"}
                  opacity={isLast ? 1 : 0.65}
                />
              );
            })}
          </svg>

          <div className="pro-market-x-axis">
            {xLabelIndexes.map((index) => {
              const point = chart.points[index];
              return <span key={`${point.timestamp}-${index}`}>{labelForDate(point.timestamp)}</span>;
            })}
          </div>
        </div>
      </div>

      <div className="pro-market-stats-grid">
        <div>
          <span>24h Avg Volume</span>
          <strong>{formatVolume(stats.avgVolume)}</strong>
        </div>
        <div>
          <span>Window High</span>
          <strong>{formatPrice(stats.high)}</strong>
        </div>
        <div>
          <span>Window Low</span>
          <strong>{formatPrice(stats.low)}</strong>
        </div>
        <div>
          <span>Market Volume</span>
          <strong>{formatVolume(market.volume)}</strong>
        </div>
      </div>

      <div className="pro-market-book-row">
        <div>
          <span className="label">Best Bid</span>
          <span className="value bid">{formatPrice(stats.bid)}</span>
        </div>
        <div>
          <span className="label">Best Ask</span>
          <span className="value ask">{formatPrice(stats.ask)}</span>
        </div>
        <div>
          <span className="label">Spread</span>
          <span className="value">{(stats.spread * 100).toFixed(2)}¢</span>
        </div>
      </div>
    </section>
  );
}
