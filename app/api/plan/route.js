import { GoogleGenAI } from "@google/genai";

const obj = (properties) => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});
const str = { type: "string" };
const num = { type: "number" };
const list = (items) => ({ type: "array", items });

const schema = obj({
  title: str,
  days: list(obj({
    theme: str,
    stops: list(obj({ time: str, name: str, why: str, lat: num, lng: num })),
  })),
});

export async function POST(req) {
  try {
    const { destination, days, budget, interests } = await req.json();
    const n = Number(days);
    if (!destination?.trim() || destination.length > 100 || !Number.isInteger(n) || n < 1 || n > 7) {
      return Response.json({ error: "Enter a destination and 1 to 7 days." }, { status: 400 });
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const res = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
      contents: JSON.stringify({ destination, days: n, budget, interests: String(interests ?? "").slice(0, 300) }),
      config: {
        systemInstruction: "You are a travel planner. Suggest real places, 3-5 stops per day, grouped by area to cut travel time, with accurate coordinates.",
        responseMimeType: "application/json",
        responseJsonSchema: schema,
      },
    });

    return Response.json(JSON.parse(res.text));
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Could not create the plan. Check the API key and model, then try again." }, { status: 500 });
  }
}