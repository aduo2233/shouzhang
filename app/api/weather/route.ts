export const dynamic = "force-dynamic";

type OpenMeteoCurrent = {
  time: string;
  temperature_2m: number;
  apparent_temperature: number;
  relative_humidity_2m: number;
  precipitation: number;
  rain: number;
  showers: number;
  snowfall: number;
  weather_code: number;
  cloud_cover: number;
  wind_speed_10m: number;
  wind_gusts_10m: number;
  is_day: number;
};

type OpenMeteoResponse = {
  latitude: number;
  longitude: number;
  timezone: string;
  current: OpenMeteoCurrent;
};

function weatherDescription(code: number) {
  if (code === 0) return "晴朗";
  if (code === 1) return "大部晴朗";
  if (code === 2) return "局部多云";
  if (code === 3) return "阴天";
  if (code === 45 || code === 48) return "有雾";
  if ([51, 53, 55, 56, 57].includes(code)) return "毛毛雨";
  if ([61, 63, 65, 66, 67].includes(code)) return "降雨";
  if ([71, 73, 75, 77].includes(code)) return "降雪";
  if ([80, 81, 82].includes(code)) return "阵雨";
  if (code === 85 || code === 86) return "阵雪";
  if ([95, 96, 99].includes(code)) return "雷雨";
  return "天气变化中";
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const latitude = Number(params.get("lat"));
  const longitude = Number(params.get("lon"));

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    return Response.json({ error: "经纬度无效" }, { status: 400 });
  }

  const endpoint = new URL("https://api.open-meteo.com/v1/forecast");
  endpoint.searchParams.set("latitude", latitude.toFixed(4));
  endpoint.searchParams.set("longitude", longitude.toFixed(4));
  endpoint.searchParams.set("current", [
    "temperature_2m",
    "apparent_temperature",
    "relative_humidity_2m",
    "precipitation",
    "rain",
    "showers",
    "snowfall",
    "weather_code",
    "cloud_cover",
    "wind_speed_10m",
    "wind_gusts_10m",
    "is_day",
  ].join(","));
  endpoint.searchParams.set("timezone", "auto");

  try {
    const response = await fetch(endpoint, { headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error(`Open-Meteo ${response.status}`);
    const data = await response.json() as OpenMeteoResponse;
    const current = data.current;

    return Response.json({
      weather: {
        latitude: data.latitude,
        longitude: data.longitude,
        timezone: data.timezone,
        observedAt: current.time,
        temperature: current.temperature_2m,
        apparentTemperature: current.apparent_temperature,
        humidity: current.relative_humidity_2m,
        precipitation: current.precipitation,
        rain: current.rain + current.showers,
        snowfall: current.snowfall,
        weatherCode: current.weather_code,
        description: weatherDescription(current.weather_code),
        cloudCover: current.cloud_cover,
        windSpeed: current.wind_speed_10m,
        windGusts: current.wind_gusts_10m,
        isDay: current.is_day === 1,
      },
    }, { headers: { "Cache-Control": "public, max-age=300" } });
  } catch {
    return Response.json({ error: "暂时无法读取实时天气" }, { status: 502 });
  }
}
