
import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { apiError } from '@/lib/errors';
import { getCurrentUser } from '@/lib/auth';

const extractedSchema = z.object({
  title: z.string().min(3).max(120),
  description: z.string().min(10).max(5000),
  category: z.string().min(1).max(60),
  priority: z.enum(['Low', 'Medium', 'High'])
});

const inputSchema = z.object({
  text: z.string().trim().min(20).max(10000)
});

export async function POST(req: NextRequest) {
  try {
    // 1. Authenticate user
    const user = await getCurrentUser();

    // 2. Check role-based access
    if (user.role !== 'Creator') {
      return apiError(
        'Only Creators can extract request details.',
        403
      );
    }

    // 3. Check Gemini API configuration
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return apiError(
        'LLM extraction is not configured. Add GEMINI_API_KEY to enable it.',
        503
      );
    }

    // 4. Parse request body
    let body: unknown;

    try {
      body = await req.json();
    } catch {
      return apiError(
        'Request body must be valid JSON.',
        400
      );
    }

    // 5. Validate input
    const parsed = inputSchema.safeParse(body);

    if (!parsed.success) {
      return apiError(
        'Provide source text between 20 and 10,000 characters.',
        400,
        parsed.error.flatten()
      );
    }

    // 6. Initialize Gemini
    const ai = new GoogleGenAI({ apiKey });

    // 7. Generate structured extraction
    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL ?? 'gemini-3.5-flash-lite',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `You are an assistant that extracts structured
request details from user-provided text.

Extract:
- A concise request title.
- A clear and informative description.
- A short category.
- A priority based only on the urgency stated in the text.

Rules:
- Do not invent facts.
- Do not add information that is not present in the source.
- If urgency is not explicitly stated, use Medium.
- Priority must be Low, Medium, or High.

Source text:
${parsed.data.text}`
            }
          ]
        }
      ],
      config: {
        responseMimeType: 'application/json',
        responseJsonSchema: {
          type: 'object',
          properties: {
            title: {
              type: 'string',
              description: 'A concise request title, 3 to 120 characters.'
            },
            description: {
              type: 'string',
              description: 'A clear request description, 10 to 5000 characters.'
            },
            category: {
              type: 'string',
              description: 'A short category label, 1 to 60 characters.'
            },
            priority: {
              type: 'string',
              enum: ['Low', 'Medium', 'High']
            }
          },
          required: [
            'title',
            'description',
            'category',
            'priority'
          ],
          additionalProperties: false
        }
      }
    });

    // 8. Check model response
    const responseText = response.text;

    if (!responseText) {
      return apiError(
        'Could not extract structured request details.',
        422
      );
    }

    // 9. Parse JSON response
    let result: unknown;

    try {
      result = JSON.parse(responseText);
    } catch {
      return apiError(
        'The model returned an invalid structured response.',
        422
      );
    }

    // 10. Validate extracted data using Zod
    const validated = extractedSchema.safeParse(result);

    if (!validated.success) {
      return apiError(
        'The extracted request details did not pass validation.',
        422,
        validated.error.flatten()
      );
    }

    // 11. Return extracted data
    return NextResponse.json({
      data: validated.data
    });

  } catch (e) {
    const unauth =
      e instanceof Error &&
      e.message === 'UNAUTHENTICATED';

    return apiError(
      unauth
        ? 'Please sign in.'
        : 'Extraction failed. Please try again.',
      unauth ? 401 : 502
    );
  }
}
