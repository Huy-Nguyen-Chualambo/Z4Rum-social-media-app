"use client";
import { useEffect, useState } from "react";

type CityKey = "hanoi" | "hcmc";
type WeatherPayload = { temperature: number | null; description: string; isDay: "yes" | "no" };

const translate = (description: string, isDay: "yes" | "no"): string => {
  const text = description.toLowerCase();
  if (/(thunder|storm)/.test(text)) return "Mưa dông";
  if (/(heavy rain|torrential)/.test(text)) return "Mưa lớn";
  if (/(rain|drizzle|shower)/.test(text)) return "Mưa";
  if (/(partly cloudy)/.test(text)) return "Có mây";
  if (/(cloud|overcast)/.test(text)) return "Nhiều mây";
  if (/(fog|mist|haze)/.test(text)) return "Sương mù";
  if (/(clear|sunny)/.test(text)) return isDay === "no" ? "Trời quang đêm" : "Trời quang";
  if (/(snow|sleet|hail)/.test(text)) return "Tuyết";
  if (/(wind|breeze|gust)/.test(text)) return "Gió mạnh";
  return "Thời tiết ổn định";
};

export default function Weather() {
  const [city, setCity] = useState<CityKey>("hanoi");
  const [weather, setWeather] = useState<WeatherPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/weather?city=${city}`, { signal: controller.signal, cache: "no-store" });
        if (!res.ok) throw new Error("Weather fetch failed");
        setWeather(await res.json());
      } catch {
        if (!controller.signal.aborted) setWeather(null);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();
    return () => controller.abort();
  }, [city]);

  return (
    <div className="flex h-11 w-fit items-center gap-2 rounded-full bg-surface pl-3 pr-4 text-sm">
      <select aria-label="Thành phố" value={city} onChange={(event) => setCity(event.target.value as CityKey)} className="h-full rounded-full bg-surface font-semibold text-fg">
        <option value="hanoi">Hà Nội</option>
        <option value="hcmc">TP.HCM</option>
      </select>
      <span className="tabular-nums text-muted" title={weather ? translate(weather.description, weather.isDay) : undefined}>
        {loading ? "…" : weather?.temperature != null ? `${weather.temperature}°C` : "—"}
      </span>
    </div>
  );
}
