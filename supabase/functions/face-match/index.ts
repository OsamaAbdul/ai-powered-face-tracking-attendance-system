import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { captureImage, referenceImages } = await req.json();
    
    if (!captureImage || !referenceImages || referenceImages.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Missing required images' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    console.log(`Processing face match request with ${referenceImages.length} reference images`);

    // Build content array with capture image and all reference images
    const imageContent = [
      {
        type: "text",
        text: `You are a facial recognition system for the 02 Innovation Hubs TVET Program attendance system.

TASK: Compare the CAPTURE image (first image) against the REFERENCE images (subsequent images) to find the best match.

Each reference image has a learner_id associated with it. The reference images are provided in order with their learner_ids: ${referenceImages.map((r: any, i: number) => `Image ${i + 2}: ${r.learner_id}`).join(', ')}

INSTRUCTIONS:
1. Analyze the facial features in the CAPTURE image
2. Compare against each REFERENCE image
3. Determine if there's a match based on facial features (eyes, nose, mouth, face shape, etc.)
4. Return the best match if confidence is above 70%

RESPOND ONLY with valid JSON in this exact format:
{
  "matched": true/false,
  "learner_id": "uuid-of-matched-learner" or null,
  "confidence": 0-100,
  "reason": "brief explanation"
}

If no match is found or confidence is below 70%, return matched: false with learner_id: null.`
      },
      {
        type: "image_url",
        image_url: {
          url: captureImage.startsWith('data:') ? captureImage : `data:image/jpeg;base64,${captureImage}`
        }
      },
      ...referenceImages.map((ref: any) => ({
        type: "image_url",
        image_url: {
          url: ref.photo_url.startsWith('data:') ? ref.photo_url : ref.photo_url
        }
      }))
    ];

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "user",
            content: imageContent
          }
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI Gateway error:", response.status, errorText);
      
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again later." }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add more credits." }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      throw new Error(`AI Gateway error: ${response.status}`);
    }

    const data = await response.json();
    const aiResponse = data.choices?.[0]?.message?.content;
    
    console.log("AI Response:", aiResponse);

    // Parse the JSON response from the AI
    let result;
    try {
      // Extract JSON from the response (handle markdown code blocks)
      const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        result = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("No JSON found in response");
      }
    } catch (parseError) {
      console.error("Failed to parse AI response:", parseError);
      result = {
        matched: false,
        learner_id: null,
        confidence: 0,
        reason: "Failed to process face matching"
      };
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Face match error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Face matching failed';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
