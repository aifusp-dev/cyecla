import "server-only";
import { queryTable, buildSchemaSummary, type QueryTableArgs } from "@/lib/queryEngine";

const DEFAULT_MODEL = "gemini-2.5-flash";

export type ChatTurn = { role: "user" | "model"; content: string };

const QUERY_TABLE_TOOL = {
  name: "query_table",
  description:
    "Consulta datos reales de una tabla del usuario (filtra y/o agrega). Úsala siempre para cualquier cifra, total o fila concreta.",
  parameters: {
    type: "OBJECT",
    properties: {
      table: { type: "STRING", description: "Nombre exacto de la tabla." },
      filters: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          properties: {
            column: { type: "STRING" },
            operator: {
              type: "STRING",
              enum: [
                "equals",
                "contains",
                "greaterThan",
                "lessThan",
                "greaterThanOrEqual",
                "lessThanOrEqual",
                "between",
              ],
            },
            value: { type: "STRING" },
            value2: { type: "STRING", nullable: true },
          },
          required: ["column", "operator", "value"],
        },
      },
      aggregate: {
        type: "OBJECT",
        nullable: true,
        properties: {
          op: { type: "STRING", enum: ["sum", "avg", "count", "min", "max"] },
          column: { type: "STRING", nullable: true },
        },
        required: ["op"],
      },
      groupBy: { type: "STRING", nullable: true },
      limit: { type: "INTEGER", nullable: true },
    },
    required: ["table"],
  },
};

type GeminiPart =
  | { text: string }
  | { functionCall: { name: string; args: Record<string, unknown> } }
  | { functionResponse: { name: string; response: Record<string, unknown> } };

type GeminiContent = { role: "user" | "model"; parts: GeminiPart[] };

async function callGemini(contents: GeminiContent[], systemPrompt: string) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY no está configurada en el servidor.");
  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents,
        systemInstruction: { parts: [{ text: systemPrompt }] },
        tools: [{ functionDeclarations: [QUERY_TABLE_TOOL] }],
        generationConfig: { thinkingConfig: { thinkingBudget: 0 } },
      }),
    }
  );

  if (!response.ok) {
    const errorBody = await response.text().catch(() => "");
    throw new Error(`Error al consultar la IA (${response.status}): ${errorBody.slice(0, 300)}`);
  }

  return response.json();
}

export async function answerDataQuestion(
  companyId: string,
  question: string,
  history: ChatTurn[]
): Promise<string> {
  const schemaSummary = await buildSchemaSummary(companyId);

  const systemPrompt = `Eres el asistente de datos de "Carrocerias Yecla". SIEMPRE que la pregunta implique
totales, cifras, fechas o filas concretas, DEBES usar la herramienta query_table para
obtenerlos — nunca inventes ni estimes números. Si la tabla o columna mencionada no
existe, dilo claramente usando la lista de tablas/columnas disponibles que te devuelva
la herramienta. Responde en español, formatea importes en euros.

Tablas disponibles:
${schemaSummary}`;

  let contents: GeminiContent[] = [
    ...history.map((h) => ({ role: h.role, parts: [{ text: h.content }] as GeminiPart[] })),
    { role: "user", parts: [{ text: question }] },
  ];

  for (let i = 0; i < 5; i++) {
    const data = await callGemini(contents, systemPrompt);
    const parts: GeminiPart[] = data?.candidates?.[0]?.content?.parts ?? [];
    const calls = parts.filter(
      (p): p is Extract<GeminiPart, { functionCall: unknown }> => "functionCall" in p
    );

    if (calls.length === 0) {
      const text = parts
        .filter((p): p is Extract<GeminiPart, { text: string }> => "text" in p)
        .map((p) => p.text)
        .join("");
      if (!text) throw new Error("La IA no devolvió ninguna respuesta.");
      return text;
    }

    contents = [...contents, { role: "model", parts }];

    const responses: GeminiPart[] = await Promise.all(
      calls.map(async (c) => ({
        functionResponse: {
          name: c.functionCall.name,
          response: (await queryTable(companyId, c.functionCall.args as unknown as QueryTableArgs)) as Record<
            string,
            unknown
          >,
        },
      }))
    );

    contents = [...contents, { role: "user", parts: responses }];
  }

  throw new Error("La IA no llegó a una respuesta tras varios intentos.");
}
