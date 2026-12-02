"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  createChart, HistogramSeries, LineSeries, LineStyle, CrosshairMode,
  TickMarkType, type IChartApi, type MouseEventParams, type Time,
} from "lightweight-charts";

/** Compact wire format (keeps the page payload small): [date, close, volume] and [date, nav]. */
export type ChartPoint = [time: string, close: number, volume: number];
export type NavChartPoint = [time: string, nav: number];

const RANGES = ["1M", "3M", "6M", "YTD", "1Y", "ALL"] as const;
type RangeKey = (typeof RANGES)[number];

const COLORS = { price: "#1d3b6e", nav: "#a8641a", up: "rgba(21,127,61,0.45)", down: "rgba(180,35,24,0.45)", grid: "#efede8", text: "#4a5568" };

function startFor(range: RangeKey, last: string): string | null {
  if (range === "ALL") return null;
  if (range === "YTD") return `${last.slice(0, 4)}-01-01`;
  const months = { "1M": 1, "3M": 3, "6M": 6, "1Y": 12 }[range];
  const d = new Date(`${last}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() - months);
  return d.toISOString().slice(0, 10);
}

const EN_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Data uses "YYYY-MM-DD" strings; the library may hand back a BusinessDay object or a timestamp. */
function toIso(time: Time): string {
  if (typeof time === "string") return time;
  if (typeof time === "number") return new Date(time * 1000).toISOString().slice(0, 10);
  return `${time.year}-${String(time.month).padStart(2, "0")}-${String(time.day).padStart(2, "0")}`;
}

function tickLabel(time: Time, type: TickMarkType, locale: "mn" | "en"): string {
  const [y, m, d] = toIso(time).split("-");
  if (type === TickMarkType.Year) return y!;
  if (type === TickMarkType.Month) return locale === "mn" ? `${Number(m)}-р сар` : EN_MONTHS[Number(m) - 1]!;
  return `${m}-${d}`;
}

const fmt = (n: number, d = 2) => n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });

interface Labels { price: string; nav: string; volume: string; all: string; ytd: string }

export function PriceChart({ prices: rawPrices, navs: rawNavs, labels, locale }: { prices: ChartPoint[]; navs: NavChartPoint[]; labels: Labels; locale: "mn" | "en" }) {
  const prices = useMemo(
    () => rawPrices.map(([time, close, volume], i) => ({ time, close, volume, up: i === 0 || close >= rawPrices[i - 1]![1] })),
    [rawPrices],
  );
  const navs = useMemo(() => rawNavs.map(([time, value]) => ({ time, value })), [rawNavs]);
  const el = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const [range, setRange] = useState<RangeKey>("1Y");
  const lastDate = prices.at(-1)?.time ?? "";

  // For each trading day: close, volume and the latest NAV published on or before it (NAV is not daily).
  const lookup = useMemo(() => {
    const out = new Map<string, { close: number; volume: number; nav?: number; navDate?: string }>();
    let j = -1;
    for (const p of prices) {
      while (j + 1 < navs.length && navs[j + 1]!.time <= p.time) j++;
      const n = j >= 0 ? navs[j] : undefined;
      out.set(p.time, { close: p.close, volume: p.volume, nav: n?.value, navDate: n?.time });
    }
    return out;
  }, [prices, navs, locale]);
  const latest = prices.at(-1);
  const [hover, setHover] = useState<string | null>(null);

  useEffect(() => {
    if (!el.current) return;
    const chart = createChart(el.current, {
      autoSize: true,
      layout: { background: { color: "transparent" }, textColor: COLORS.text, fontFamily: "inherit", fontSize: 11, panes: { separatorColor: COLORS.grid } },
      grid: { vertLines: { visible: false }, horzLines: { color: COLORS.grid } },
      rightPriceScale: { borderVisible: false },
      timeScale: { borderVisible: false, fixLeftEdge: true, fixRightEdge: true, tickMarkFormatter: (t: Time, type: TickMarkType) => tickLabel(t, type, locale) },
      crosshair: { mode: CrosshairMode.Magnet },
      localization: { timeFormatter: (t: Time) => toIso(t) },
    });
    const priceFmt = { type: "custom" as const, formatter: (p: number) => fmt(p), minMove: 0.01 };
    const priceSeries = chart.addSeries(LineSeries, { color: COLORS.price, lineWidth: 2, priceLineVisible: false, priceFormat: priceFmt });
    const navSeries = chart.addSeries(LineSeries, { color: COLORS.nav, lineWidth: 2, lineStyle: LineStyle.Dashed, priceLineVisible: false, priceFormat: priceFmt });
    const volSeries = chart.addSeries(
      HistogramSeries,
      { priceFormat: { type: "custom", formatter: (v: number) => fmt(v, 0), minMove: 1 }, priceLineVisible: false, lastValueVisible: false },
      1,
    );

    priceSeries.setData(prices.map((p) => ({ time: p.time as Time, value: p.close })));
    navSeries.setData(navs.map((n) => ({ time: n.time as Time, value: n.value })));
    volSeries.setData(prices.map((p) => ({ time: p.time as Time, value: p.volume, color: p.up ? COLORS.up : COLORS.down })));
    chart.panes()[0]?.setStretchFactor(3);
    chart.panes()[1]?.setStretchFactor(1);

    const onMove = (param: MouseEventParams<Time>) => {
      if (!param.time) return setHover(null);
      setHover(param.time as string);
    };
    chart.subscribeCrosshairMove(onMove);
    chartRef.current = chart;
    return () => {
      chart.unsubscribeCrosshairMove(onMove);
      chart.remove();
      chartRef.current = null;
    };
  }, [prices, navs]);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || !lastDate) return;
    const from = startFor(range, lastDate);
    if (!from) chart.timeScale().fitContent();
    else chart.timeScale().setVisibleRange({ from: from as Time, to: lastDate as Time });
  }, [range, lastDate, prices]);

  const shownTime = hover ?? latest?.time;
  const shown = shownTime ? { time: shownTime, ...lookup.get(shownTime) } : null;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="num flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-soft" aria-live="polite">
          <span className="font-medium text-ink">{shown?.time}</span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4 bg-brand" aria-hidden />
            {labels.price} <b className="font-semibold text-ink">{shown?.close !== undefined ? fmt(shown.close) : "—"}</b>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-4 border-t-2 border-dashed border-nav" aria-hidden />
            {labels.nav} <b className="font-semibold text-ink">{shown?.nav !== undefined ? fmt(shown.nav) : "—"}</b>
            {shown?.navDate && shown.navDate !== shown.time && <span className="text-[11px]">({shown.navDate})</span>}
          </span>
          <span>
            {labels.volume} <b className="font-semibold text-ink">{shown?.volume !== undefined ? fmt(shown.volume, 0) : "—"}</b>
          </span>
        </div>
        <div className="flex rounded-md border border-line bg-white p-0.5 text-xs" role="group" aria-label="Range">
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              aria-pressed={range === r}
              className={`rounded px-2.5 py-1 font-medium ${range === r ? "bg-brand text-white" : "text-ink-soft hover:text-ink"}`}
            >
              {r === "ALL" ? labels.all : r === "YTD" ? labels.ytd : r}
            </button>
          ))}
        </div>
      </div>
      <div ref={el} className="mt-3 h-[320px] w-full sm:h-[420px]" />
    </div>
  );
}
