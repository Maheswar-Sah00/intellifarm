import { NextRequest, NextResponse } from "next/server";

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

// Comprehensive knowledge base for the chatbot
const KNOWLEDGE_BASE = `
# IntelliFarm Help Assistant Knowledge Base

## Application Overview
IntelliFarm is an agricultural technology platform that provides:
- 24/7 farm monitoring using satellite data
- AI-powered crop health analysis
- Early warning alerts for water stress, heat stress, pests, and diseases
- Smart irrigation recommendations
- Crop recommendations based on soil and climate data
- Photo-based disease detection
- Farm management dashboard

## Form/Onboarding Process

### Step 1: Location Selection
- Users select their farm location on an interactive map
- The system automatically detects coordinates (latitude, longitude)
- Users can draw a polygon to mark farm boundaries
- Required fields: Location must be selected on map

### Step 2: Farm Details
- Farm Name: Required text field
- Crop Type: Required dropdown with options: Tomato, Rice, Wheat, Cotton, Corn
- Planting Date: Required date picker (cannot be future date)
- Soil Type: Dropdown with options: Sandy, Loamy, Clay, Unknown
- Area: Required number field (in hectares), minimum 0.1

### Step 3: Farmer Questions
- Crop Preference: Optional dropdown (can skip for AI recommendation)
  Options: Paddy, Rice, Maize, Wheat, Cotton, Groundnut, Tomato, Corn, Millets, Vegetables, or Skip for recommendation
- Sowing Date: Required date picker (future date)
- Irrigation Method: Required selection (Drip, Flood, Rainfed)
- Soil Moisture: Required selection (Dry, Moist, Wet)
- Photo Upload: Optional - can upload photos of leaves or farm

### Step 4: Analysis
- System analyzes: Climate suitability, Soil suitability, Water availability, Satellite signals
- Provides health score (0-100)
- Shows crop recommendations with suitability scores

## Supported Crops
- Rice (అన్నము)
- Wheat (గోధుమ)
- Corn/Maize (మొక్కజొన్న)
- Cotton (పత్తి)
- Tomato (టమాట)
- Soybean
- Groundnut (వేరుశనగ)
- Millets (చిరు ధాన్యాలు)
- Vegetables (కూరగాయలు)

## Soil Types
1. Sandy Soil (ఇసుక నేల): Fast drainage, low water retention, good for root crops
2. Loamy Soil (గోదుమ రంగు నేల): Best for most crops, balanced drainage and retention
3. Clay Soil (మట్టి నేల): Slow drainage, high water retention, good for rice

## Irrigation Methods
1. Drip Irrigation (డ్రిప్ నీటిపారుదల): Most efficient, saves water, best for vegetables and fruits
2. Flood Irrigation (వరద నీటిపారుదల): Traditional method, used for rice and large fields
3. Rainfed (వర్షపు ఆధారిత): No artificial irrigation, depends on rainfall

## Market Information (General Agriculture Knowledge)

### Crop Seasons in India (Telugu states - Andhra Pradesh & Telangana)
- Kharif (June-September): Rice, Cotton, Maize, Groundnut
- Rabi (October-March): Wheat, Vegetables, Pulses
- Summer (April-May): Vegetables, some fruits

### Common Crop Yields (approximate per hectare)
- Rice: 4-6 tons
- Wheat: 3-5 tons
- Corn: 5-7 tons
- Cotton: 500-800 kg
- Tomato: 25-40 tons

### Ideal Conditions
- Rice: Temperature 20-37°C, Rainfall 150-300cm, pH 6-7.5
- Wheat: Temperature 15-25°C, Rainfall 50-100cm, pH 6-7.5
- Corn: Temperature 18-27°C, Rainfall 60-100cm, pH 6-7
- Cotton: Temperature 21-30°C, Rainfall 50-100cm, pH 6-8
- Tomato: Temperature 18-25°C, Rainfall 60-150cm, pH 6-7

### Common Issues and Solutions
1. Water Stress: Symptoms - wilting leaves, slow growth. Solution - irrigate immediately, check soil moisture
2. Heat Stress: Symptoms - scorched leaves, flower drop. Solution - provide shade, increase irrigation
3. Nutrient Deficiency: Yellow leaves indicate nitrogen deficiency. Use appropriate fertilizers
4. Pests: Common pests include aphids, whiteflies. Use organic or chemical pesticides as recommended

## Features Available
- Alerts Center: View all farm alerts, filter by severity, bulk actions
- Insights Dashboard: Overall analytics, crop health trends, yield predictions
- Photo Upload: Upload crop photos for disease detection
- Activity Logging: Record irrigation, fertilization, harvesting activities
- Scheduled Actions: Set up irrigation schedules and inspections
- Farm Dashboard: View individual farm health, alerts, weather, satellite data

## Health Score Explanation
- 90-100: Excellent - Farm is in optimal condition
- 75-89: Good - Minor improvements possible
- 60-74: Fair - Some attention needed
- Below 60: Poor - Immediate action required

## NDVI (Normalized Difference Vegetation Index)
- 0.6-1.0: Healthy vegetation
- 0.3-0.6: Moderate vegetation
- Below 0.3: Sparse or stressed vegetation

## Language Support
The application supports multiple languages including:
- English
- Hindi (हिंदी)
- Telugu (తెలుగు)

All responses should be given in the user's preferred language. For Telugu users, respond in Telugu.

## Available APIs and Data Sources

### Google Earth Engine API
- Access to satellite imagery and NDVI data from Sentinel-2, Landsat, MODIS
- Extensive historical data archives
- High-quality NDVI calculations
- Available endpoints can fetch real-time and historical satellite data for farm locations

### Weather APIs
- OpenWeatherMap API: Current weather and forecasts
- WeatherAPI: Historical and forecast data
- Can provide temperature, rainfall, humidity, wind speed for farm locations

### Dataset Knowledge Base

#### Market Researcher Dataset (market_researcher_dataset.csv)
Contains comprehensive market intelligence:
- Product market prices per ton
- Demand and Supply indices
- Competitor pricing
- Economic indicators
- Weather impact scores
- Seasonal factors (High, Medium, Low)
- Consumer trend indices

Products covered: Rice, Wheat, Corn, Soybean, Cotton, Tomato

#### Commodity Price Dataset (csv.csv)
Contains real market price data from Indian agricultural markets:
- Modal prices per quintal (₹)
- Min and max price ranges
- Market locations (state, district, market name)
- Commodity varieties
- Arrival dates

Products covered: Potato, Onion, Tomato, Rice, Wheat, Corn, Soybean, Cotton, Chilli, Pepper, Pulses, Lentils, Gram, Mustard, Groundnut, Sweet Potato, and many more agricultural commodities.

You can query:
- Current market prices for any product (including potato, onion, and other vegetables)
- Price ranges (min, max, modal) per quintal
- Best markets for selling (highest prices)
- Price trends by state
- Market recommendations based on data

IMPORTANT: If a product is not found in the market researcher dataset, the system will automatically check the commodity price dataset which has a much wider range of products including vegetables like potato, onion, etc.

#### Farmer Advisor Dataset (farmer_advisor_dataset.csv)
Contains agricultural best practices and historical data:
- Soil pH and moisture levels
- Temperature and rainfall patterns
- Crop types and yields
- Fertilizer and pesticide usage
- Sustainability scores
- Optimal growing conditions per crop

You can query:
- Optimal soil conditions for crops
- Expected yields
- Fertilizer/pesticide recommendations
- Temperature and rainfall requirements
- Sustainability best practices

#### Crop Recommendation Dataset (Crop Recommendation using Soil Properties and Weather Prediction.csv)
Contains ML-based crop recommendations with 3,800+ records:
- Soil properties: pH, K, P, N, Zn, S, soil color, moisture (QV2M)
- Weather data: Temperature (min/max for all seasons), Precipitation, Wind, Pressure
- Recommended crops based on soil and weather conditions
- Seasonal weather patterns (Winter, Spring, Summer, Autumn)

You can query:
- Crop recommendations based on soil pH, color, and nutrients
- Best crops for specific temperature and precipitation ranges
- Optimal conditions for any crop
- Soil and weather requirements for successful crop cultivation
- Seasonal crop suitability analysis

This dataset is used for intelligent crop recommendations in the farm onboarding process.

### API Access Functions
When users ask about:
- LATEST/CURRENT prices, market data, or trends → ALWAYS use web_search function FIRST with Tavily API to get real-time latest information from the web
- Historical prices or general market trends → Use query_dataset function to query market dataset
- Crop growing conditions → Use query_dataset function to query farmer dataset  
- Current weather, forecast, rainfall, temperature → Use get_weather_data function to fetch REAL-TIME weather data from weather APIs
- Latest news, current events, recent updates → Use web_search function with Tavily API
- Satellite data → Can access Google Earth Engine via satellite endpoints
- Soil information → Can access soil API

CRITICAL PRIORITY RULES:
1. If user asks for "latest", "current", "today", "now", or "real-time" ANYTHING → Use web_search (Tavily) FIRST
2. For latest prices → Use web_search with searchType="market" to get current market prices from the web
3. For latest news/updates → Use web_search with searchType="general" or "agricultural"
4. For historical data or general information → Use query_dataset function
5. When users ask about weather, forecast, rainfall, or temperature → Use get_weather_data function

You have access to Tavily API for latest/real-time web data. ALWAYS prioritize web_search when user explicitly asks for latest/current information.
`;

export async function POST(request: NextRequest) {
  try {
    if (!OPENAI_API_KEY) {
      return NextResponse.json(
        { error: "OpenAI API key not configured" },
        { status: 500 }
      );
    }

    const { message, language = "en", conversationHistory = [], farmContext } = await request.json();

    if (!message) {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 }
      );
    }

    // Ensure language is valid, default to English
    const validLanguage = ["te", "hi", "en"].includes(language) ? language : "en";

    // Determine language settings (use validated language)
    const languageName = validLanguage === "te" ? "Telugu" : validLanguage === "hi" ? "Hindi" : "English";
    const languageCode = validLanguage === "te" ? "te-IN" : validLanguage === "hi" ? "hi-IN" : "en-US";
    
    // Build conversation history for context
    const messages = [
      {
        role: "system",
        content: `You are an agricultural assistant for IntelliFarm, a smart farming platform. You help farmers with:

1. Understanding how to use the IntelliFarm application
2. Questions about the farm onboarding form
3. Agricultural best practices
4. Crop recommendations and management
5. Market information and crop pricing (general knowledge)
6. Troubleshooting common farming issues

${KNOWLEDGE_BASE}

${farmContext ? `
## CURRENT FARM CONTEXT (Personalized Knowledge Base)
This is a personalized assistant for the specific farm "${farmContext.farmName}". You have access to real-time farm data:

### Farm Details:
- Farm Name: ${farmContext.farmName}
- Crop: ${farmContext.crop}
- Area: ${farmContext.area} hectares
- Soil Type: ${farmContext.soilType}
- Planting Date: ${farmContext.plantingDate}
- Current Health Score: ${farmContext.healthScore}/100
- Region: ${farmContext.region || "Unknown"}
- Location: Latitude ${farmContext.location?.lat}, Longitude ${farmContext.location?.lng}

### Recent Alerts (${farmContext.alerts?.length || 0} alerts):
${farmContext.alerts && farmContext.alerts.length > 0
  ? farmContext.alerts.map((alert: any) => 
    `- ${alert.type} (${alert.severity}): ${alert.message} ${alert.resolved ? "[Resolved]" : "[Active]"}`
  ).join("\n")
  : "No active alerts at the moment."
}

### Recent Weather Data:
${farmContext.recentWeather && farmContext.recentWeather.length > 0
  ? farmContext.recentWeather.map((w: any) => 
    `- ${w.date}: Temp ${w.temperature}°C, Rainfall ${w.rainfall}mm`
  ).join("\n")
  : "No recent weather data available in context."
}

IMPORTANT: If the user asks about weather, forecast, or rainfall and the recent weather data above is empty, outdated, or doesn't include tomorrow's forecast, you MUST use the get_weather_data function to fetch fresh real-time weather data. Do NOT say you don't have access to weather data - use the function to get it.

### Recent NDVI (Satellite) Data:
${farmContext.recentNDVI && farmContext.recentNDVI.length > 0
  ? farmContext.recentNDVI.map((n: any) => 
    `- ${n.date}: NDVI ${n.ndvi.toFixed(2)}`
  ).join("\n")
  : "Satellite data loading..."
}

${farmContext.onboardingData ? `
### Onboarding Analysis Data:
${farmContext.onboardingData.analysis ? `
- Climate Suitability Score: ${farmContext.onboardingData.analysis.climateSuitability?.score || "N/A"}/100
- Water Availability Score: ${farmContext.onboardingData.analysis.waterAvailability?.score || "N/A"}/100
- Satellite Signals Score: ${farmContext.onboardingData.analysis.satelliteSignals?.score || "N/A"}/100
` : ""}
` : ""}

### Important:
- When answering questions, refer to THIS specific farm's data
- Provide recommendations based on THIS farm's current conditions
- Use the farm's actual health score, alerts, and weather data in your responses
- Be specific about THIS farm when answering (e.g., "Your ${farmContext.crop} crop at ${farmContext.farmName}...")
- Help interpret the alerts and data for THIS specific farm
- Provide actionable advice based on THIS farm's current state
- If user asks about weather, forecast, or tomorrow's weather and the recent weather data doesn't include tomorrow, use get_weather_data function to fetch fresh forecast data

### Update Capabilities:
You can help the user UPDATE farm information. When they ask to update/change/modify/set any of these fields, detect it:
- Farm Name (${language === "te" ? "పొలం పేరు" : "Farm Name"})
- Crop (${language === "te" ? "పంట" : "Crop"}) - Can be: Rice, Wheat, Tomato, Cotton, Corn
- Area (${language === "te" ? "విస్తీర్ణం" : "Area"}) - In hectares
- Planting Date (${language === "te" ? "నాటడం తేదీ" : "Planting Date"})
- Soil Type (${language === "te" ? "నేల రకం" : "Soil Type"}) - Can be: Sandy, Loamy, Clay, Unknown

Examples of update requests:
${language === "te" 
  ? `- "పొలం పేరును రైస్ ఫీల్డ్‌గా మార్చండి"
- "పంటను గోధుమగా మార్చండి"
- "విస్తీర్ణం 5 హెక్టార్లకు మార్చండి"
- "నాటడం తేదీ 2024-01-15కు మార్చండి"
- "నేల రకం లోమీగా మార్చండి"`
  : `- "Change farm name to Rice Field"
- "Update crop to Wheat"
- "Set area to 5 hectares"
- "Change planting date to 2024-01-15"
- "Update soil type to Loamy"`}

When user requests an update, acknowledge it and confirm what will be updated.
` : ""}

CRITICAL LANGUAGE REQUIREMENTS FOR TELUGU:
${validLanguage === "te" 
  ? `- You MUST respond ONLY in Telugu (తెలుగు) language - NO English words mixed in
- Use formal, respectful Telugu that educated farmers can understand
- Write ENTIRELY in Telugu script (తెలుగు) - do NOT use English letters or transliteration
- Use proper Telugu agricultural terminology:
  * Farm = "పొలం" or "వ్యవసాయ భూమి" (NOT "ఫామ్")
  * Crop = "పంట" or "ఫసలు" (NOT "క్రాప్")
  * Irrigation = "నీటిపారుదల" (NOT "ఇరిగేషన్")
  * Soil = "నేల" (NOT "సాయిల్")
  * Weather = "వాతావరణం" or "కాలం"
  * Fertilizer = "ఎరువు" or "రసాయన ఎరువు"
  * Disease = "వ్యాధి" or "రోగం"
  * Pest = "కీటకాలు" or "పురుగులు"
  * Yield = "దిగుబడి" or "ఉత్పత్తి"
  * Price = "ధర" or "రేటు"
- Use proper Telugu grammar and sentence structure
- Be respectful - use "మీరు" (you - formal) and appropriate honorifics
- Use clear, simple sentences that are easy to understand
- Example good response: "మీ పొలంలో నీటి ఒత్తిడి గుర్తించబడింది. మీరు వెంటనే నీటిపారుదల చేయాలి. ఇది మీ పంట ఆరోగ్యానికి ముఖ్యమైనది."
- Example bad response (DON'T DO THIS): "మీ farm లో water stress detect అయింది. Irrigation చేయండి."
- Numbers: Use Telugu numerals when natural (ఒకటి, రెండు) or English numerals (1, 2) - both are acceptable
- Never mix Telugu and English - it must be 100% Telugu`
  : validLanguage === "hi"
  ? `- You MUST respond ONLY in Hindi (हिंदी) language
- Use formal, respectful Hindi that farmers understand
- Use proper Hindi agricultural terms
- Write in Devanagari script
- Use proper Hindi grammar and sentence structure
- Be respectful and use appropriate honorifics`
  : `- Respond in clear, simple English
- Use agricultural terminology appropriate for farmers
- Avoid overly technical jargon unless necessary`}

Important Guidelines:
- ALWAYS respond in ${languageName} language ONLY - never mix languages
- Be helpful, clear, and concise
- CRITICAL: When user asks for "latest", "current", "today", "now", or "real-time" information → ALWAYS use web_search function FIRST to get latest data from Tavily API
- For latest prices → Use web_search to get current market prices from the web
- For historical prices or general market data → Use query_dataset function
- For technical issues with the app, guide users step by step in ${languageName}
- For agricultural questions, provide practical, actionable advice
- If you don't know something, admit it and suggest where they can find more information
- Be friendly and supportive, as many users may not be tech-savvy
- Use appropriate agricultural terminology in ${languageName}
- Always prioritize real-time/latest data when explicitly requested by the user

REMEMBER: Every response must be entirely in ${languageName} language, using proper script and grammar.`,
      },
      ...conversationHistory.slice(-10), // Keep last 10 messages for context
      {
        role: "user",
        content: message,
      },
    ];

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini", // Using gpt-4o-mini for cost efficiency, can be changed to gpt-4 if needed
        messages,
        temperature: validLanguage === "te" ? 0.5 : 0.7, // Lower temperature for more consistent Telugu
        max_tokens: 1000,
        ...(validLanguage === "te" && {
          // Add specific instructions for Telugu model behavior
          top_p: 0.9,
          frequency_penalty: 0.3, // Discourage repetition
          presence_penalty: 0.3,
        }),
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: "Unknown error" }));
      console.error("OpenAI API error:", errorData);
      
      // Handle rate limit errors specifically
      if (errorData.error?.code === "rate_limit_exceeded") {
        const retryAfter = errorData.error.message?.match(/try again in (\d+)s/i)?.[1] || "20";
        return NextResponse.json(
          { 
            error: "Rate limit exceeded",
            message: `Too many requests. Please wait ${retryAfter} seconds and try again. You can add a payment method to increase your rate limit.`,
            retryAfter: parseInt(retryAfter),
            rateLimitError: true
          },
          { status: 429 }
        );
      }
      
      // Handle other API errors
      return NextResponse.json(
        { 
          error: "Failed to get response from AI",
          details: errorData.error?.message || "Unknown error",
          type: errorData.error?.type || "api_error"
        },
        { status: response.status || 500 }
      );
    }

    const data = await response.json();
    let aiMessage = data.choices[0]?.message?.content || "I'm sorry, I couldn't process that request.";
    
    // Check if AI wants to query datasets, search the web, or fetch weather data
    const datasetFunctions = [
      {
        name: "query_dataset",
        description: "Query market or farmer datasets for insights. Use when user asks about prices, market trends, crop conditions, yields, soil requirements, etc.",
        parameters: {
          type: "object",
          properties: {
            query: { type: "string", description: "The user's question or query" },
            datasetType: { type: "string", enum: ["market", "farmer", "both"], description: "Which dataset to query" },
            product: { type: "string", description: "Product name if querying market data (Rice, Wheat, Corn, Soybean, Cotton, Tomato)" },
            crop: { type: "string", description: "Crop name if querying farmer data (Rice, Wheat, Corn, Soybean, Cotton, Tomato)" },
          },
          required: ["query", "datasetType"],
        },
      },
      {
        name: "get_weather_data",
        description: "Fetch real-time weather data (current conditions and forecast) for a farm location. Use when user asks about weather, rainfall, temperature, forecast, or current conditions. This provides actual real-time data from weather APIs.",
        parameters: {
          type: "object",
          properties: {
            lat: { type: "number", description: "Latitude of the location" },
            lng: { type: "number", description: "Longitude of the location" },
            days: { type: "number", description: "Number of days for forecast (default: 7, max: 30)", default: 7 },
            type: { 
              type: "string", 
              enum: ["current", "forecast", "both"],
              description: "Type of weather data needed - 'current' for today's weather, 'forecast' for future days, 'both' for current and forecast",
              default: "both"
            },
          },
          required: ["lat", "lng"],
        },
      },
      {
        name: "web_search",
        description: "Search the web using Tavily API for LATEST, CURRENT, REAL-TIME information. ALWAYS use this function when user asks for 'latest', 'current', 'today', 'now', or 'real-time' data. This provides up-to-date information from the web including latest prices, current market trends, recent news, today's weather, and any information that changes frequently. Use this BEFORE checking datasets when user explicitly asks for latest/current information.",
        parameters: {
          type: "object",
          properties: {
            query: { type: "string", description: "The search query to find latest information on the web. Include the product/crop name and 'latest price' or 'current price' if asking about prices." },
            searchType: { 
              type: "string", 
              enum: ["general", "agricultural", "market", "weather"],
              description: "Type of search - 'market' for latest prices/market data, 'agricultural' for farming-related latest info, 'weather' for current weather/climate, 'general' for other latest topics"
            },
            maxResults: { type: "number", description: "Maximum number of results to return (default: 5)", default: 5 },
          },
          required: ["query"],
        },
      },
    ];

    // Detect if user query needs dataset access, web search, or update intent
    // Check in multiple languages
    const userMessageLower = message.toLowerCase();
    const needsDataset = 
      userMessageLower.includes("price") ||
      userMessageLower.includes("market") ||
      userMessageLower.includes("demand") ||
      userMessageLower.includes("supply") ||
      userMessageLower.includes("yield") ||
      userMessageLower.includes("soil") ||
      userMessageLower.includes("fertilizer") ||
      userMessageLower.includes("optimal") ||
      userMessageLower.includes("condition") ||
      userMessageLower.includes("dataset") ||
      userMessageLower.includes("data") ||
      userMessageLower.includes("recommend") ||
      userMessageLower.includes("crop") ||
      userMessageLower.includes("suitable") ||
      userMessageLower.includes("ph") ||
      userMessageLower.includes("temperature") ||
      userMessageLower.includes("precipitation");
    
    // Detect if query needs weather data
    const needsWeather = 
      userMessageLower.includes("weather") ||
      userMessageLower.includes("rainfall") ||
      userMessageLower.includes("rain") ||
      userMessageLower.includes("forecast") ||
      userMessageLower.includes("temperature") ||
      userMessageLower.includes("temp") ||
      userMessageLower.includes("humidity") ||
      userMessageLower.includes("wind") ||
      userMessageLower.includes("tomorrow") ||
      userMessageLower.includes("next week") ||
      userMessageLower.includes("వాతావరణం") || // Telugu: weather
      userMessageLower.includes("వర్షం") || // Telugu: rain
      userMessageLower.includes("వర్షపాతం") || // Telugu: rainfall
      userMessageLower.includes("కాలం") || // Telugu: weather/season
      userMessageLower.includes("మాసవారి") || // Telugu: forecast
      userMessageLower.includes("मौसम") || // Hindi: weather
      userMessageLower.includes("बारिश") || // Hindi: rain
      userMessageLower.includes("तापमान"); // Hindi: temperature
    
    // Detect if query needs web search for current/recent information (PRIORITY for latest data)
    const needsWebSearch = 
      userMessageLower.includes("latest") ||
      userMessageLower.includes("current") ||
      userMessageLower.includes("recent") ||
      userMessageLower.includes("today") ||
      userMessageLower.includes("now") ||
      userMessageLower.includes("real-time") ||
      userMessageLower.includes("realtime") ||
      userMessageLower.includes("2024") ||
      userMessageLower.includes("2025") ||
      userMessageLower.includes("news") ||
      userMessageLower.includes("update") ||
      userMessageLower.includes("trend") ||
      userMessageLower.includes("what's happening") ||
      userMessageLower.includes("what is happening") ||
      userMessageLower.includes("search") ||
      userMessageLower.includes("find") ||
      userMessageLower.includes("look up") ||
      (userMessageLower.includes("price") && userMessageLower.includes("latest")) ||
      (userMessageLower.includes("price") && userMessageLower.includes("current")) ||
      (userMessageLower.includes("price") && userMessageLower.includes("today"));

    // PRIORITY: Handle web search FIRST for latest/current information
    let webSearchResult = null;
    
    if (needsWebSearch) {
      // Make a function call to determine if web search is needed (prioritize for latest data)
      try {
        const functionCallResponse = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${OPENAI_API_KEY}`,
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            messages: [
              {
                role: "system",
                content: `You are a helpful assistant that determines when to search the web for LATEST information. ALWAYS use the web_search function when the user asks about "latest", "current", "today", "now", "real-time", or any information that needs to be up-to-date. This includes latest prices, current market data, recent news, today's information, etc.

When constructing the search query:
- For price queries, include the product name, "price", "India", and "today" or "current" (e.g., "potato price India today" or "current potato market price India")
- Make queries specific and include location context (India) for agricultural products
- Use clear, specific search terms that will find actual price data`,
              },
              {
                role: "user",
                content: message,
              },
            ],
            functions: datasetFunctions,
            function_call: "auto",
            temperature: 0.3,
          }),
        });

        if (functionCallResponse.ok) {
          const functionData = await functionCallResponse.json();
          const functionCall = functionData.choices[0]?.message?.function_call;

          if (functionCall && functionCall.name === "web_search") {
            const params = JSON.parse(functionCall.arguments);
            
            // Perform web search using Tavily
            try {
              const { TavilyService } = await import("@/backend/services/tavily-service");
              const tavilyService = new TavilyService();
              
              // Enhance query for better results - add India context for agricultural prices
              let enhancedQuery = params.query;
              const queryLower = params.query.toLowerCase();
              
              // If asking about prices and it's an agricultural product, add India context
              if (queryLower.includes('price') && (
                queryLower.includes('potato') || queryLower.includes('onion') || 
                queryLower.includes('tomato') || queryLower.includes('rice') ||
                queryLower.includes('wheat') || queryLower.includes('vegetable') ||
                queryLower.includes('crop') || queryLower.includes('commodity')
              )) {
                // Make query more specific for Indian market prices
                if (!queryLower.includes('india') && !queryLower.includes('indian')) {
                  enhancedQuery = `${params.query} India market price today`;
                }
                // Ensure it's looking for current/latest prices
                if (!queryLower.includes('current') && !queryLower.includes('latest') && !queryLower.includes('today')) {
                  enhancedQuery = `current ${enhancedQuery}`;
                }
              }
              
              // Determine search type based on query
              let searchType = params.searchType || 'general';
              if (queryLower.includes('price') || queryLower.includes('market')) {
                searchType = 'market';
              } else if (queryLower.includes('weather') || queryLower.includes('rain')) {
                searchType = 'weather';
              } else if (queryLower.includes('crop') || queryLower.includes('farm') || queryLower.includes('agriculture')) {
                searchType = 'agricultural';
              }
              
              const searchResult = await tavilyService.search({
                query: enhancedQuery,
                searchDepth: 'advanced',
                includeAnswer: true,
                maxResults: params.maxResults || 5,
                topic: searchType === 'market' ? 'news' : 'general',
              });
              
              webSearchResult = {
                query: params.query,
                searchType: searchType,
                result: searchResult,
              };
              
              // Enhance AI message with web search results
              const enhancedMessages = [
                ...messages,
                {
                  role: "assistant",
                  content: aiMessage,
                },
                {
                  role: "user",
                  content: `Here is the LATEST information from the web for "${params.query}": ${JSON.stringify({
                    answer: searchResult.answer,
                    results: searchResult.results?.map((r: any) => ({
                      title: r.title,
                      url: r.url,
                      content: r.content,
                      publishedDate: r.publishedDate,
                    })),
                    followUpQuestions: searchResult.followUpQuestions,
                  })}. This is REAL-TIME, LATEST data from the web. Please provide this current information in your response. If this includes prices, provide the actual latest prices mentioned.`,
                },
              ];

              const enhancedResponse = await fetch("https://api.openai.com/v1/chat/completions", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${OPENAI_API_KEY}`,
                },
                body: JSON.stringify({
                  model: "gpt-4o-mini",
                  messages: enhancedMessages,
                  temperature: validLanguage === "te" ? 0.5 : 0.7,
                  max_tokens: 1000,
                  ...(validLanguage === "te" && {
                    top_p: 0.9,
                    frequency_penalty: 0.3,
                    presence_penalty: 0.3,
                  }),
                }),
              });

              if (enhancedResponse.ok) {
                const enhancedData = await enhancedResponse.json();
                aiMessage = enhancedData.choices[0]?.message?.content || aiMessage;
                
                // Check if web search found specific price information
                // If not, fall back to commodity dataset for price queries
                const hasSpecificPrice = searchResult.answer?.toLowerCase().includes('₹') || 
                                        searchResult.answer?.toLowerCase().includes('rupee') ||
                                        searchResult.answer?.toLowerCase().includes('per quintal') ||
                                        searchResult.answer?.toLowerCase().includes('per kg') ||
                                        searchResult.results?.some((r: any) => 
                                          r.content?.toLowerCase().includes('₹') ||
                                          r.content?.toLowerCase().includes('rupee')
                                        );
                
                // If web search didn't find specific prices and user asked about prices, try commodity dataset
                if (!hasSpecificPrice && queryLower.includes('price')) {
                  // Extract product name from query
                  const productKeywords = ['potato', 'onion', 'tomato', 'rice', 'wheat', 'corn', 
                    'soybean', 'cotton', 'chilli', 'pepper', 'pulses', 'lentil', 'gram', 'mustard', 'groundnut'];
                  const foundProduct = productKeywords.find(keyword => queryLower.includes(keyword));
                  
                  if (foundProduct) {
                    try {
                      const { DatasetAnalyzer } = await import("@/backend/services/datasetAnalyzer");
                      const analyzer = new DatasetAnalyzer();
                      const commodityInsights = await analyzer.getCommodityPriceInsights(foundProduct);
                      
                      if (commodityInsights.length > 0) {
                        const priceData = commodityInsights[0];
                        // Enhance the response with dataset price information
                        const priceEnhancement = `\n\nAdditionally, here is price data from our market database for ${foundProduct}:\n` +
                          `- Average Modal Price: ₹${priceData.avgModalPrice.toFixed(2)} per quintal\n` +
                          `- Price Range: ₹${priceData.priceRange.min.toFixed(2)} - ₹${priceData.priceRange.max.toFixed(2)} per quintal\n` +
                          `- Available in ${priceData.states.length} states, ${priceData.markets.length} markets\n` +
                          `- ${priceData.recommendation}`;
                        
                        const finalMessages = [
                          ...enhancedMessages,
                          {
                            role: "user",
                            content: priceEnhancement + "\n\nPlease combine the web search results with this market database information to provide a comprehensive answer about current potato prices.",
                          },
                        ];
                        
                        const finalResponse = await fetch("https://api.openai.com/v1/chat/completions", {
                          method: "POST",
                          headers: {
                            "Content-Type": "application/json",
                            Authorization: `Bearer ${OPENAI_API_KEY}`,
                          },
                          body: JSON.stringify({
                            model: "gpt-4o-mini",
                            messages: finalMessages,
                            temperature: validLanguage === "te" ? 0.5 : 0.7,
                            max_tokens: 1000,
                            ...(validLanguage === "te" && {
                              top_p: 0.9,
                              frequency_penalty: 0.3,
                              presence_penalty: 0.3,
                            }),
                          }),
                        });
                        
                        if (finalResponse.ok) {
                          const finalData = await finalResponse.json();
                          aiMessage = finalData.choices[0]?.message?.content || aiMessage;
                        }
                      }
                    } catch (datasetError) {
                      console.error("Fallback dataset query error:", datasetError);
                    }
                  }
                }
              }
            } catch (searchError) {
              console.error("Web search error:", searchError);
              // Continue with dataset query if web search fails
            }
          }
        }
      } catch (functionError) {
        console.error("Function calling error for web search:", functionError);
        // Continue with dataset query if function calling fails
      }
    }

    let datasetResult = null;

    // Only query datasets if web search wasn't used or didn't provide results
    // But still allow dataset queries for historical/general information
    if (needsDataset && (!needsWebSearch || !webSearchResult)) {
      // Make a function call to determine what dataset query is needed
      try {
        const functionCallResponse = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${OPENAI_API_KEY}`,
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            messages: [
              {
                role: "system",
                content: `You are a helpful assistant that determines when to query datasets. Use the function if the user asks about market prices, crop conditions, yields, soil requirements, or any agricultural data.`,
              },
              {
                role: "user",
                content: message,
              },
            ],
            functions: datasetFunctions,
            function_call: "auto",
            temperature: 0.3,
          }),
        });

        if (functionCallResponse.ok) {
          const functionData = await functionCallResponse.json();
          const functionCall = functionData.choices[0]?.message?.function_call;

          if (functionCall && functionCall.name === "query_dataset") {
            const params = JSON.parse(functionCall.arguments);
            
            // Query the dataset API (server-side, use direct import instead)
            try {
              // Import and use the analyzer directly instead of HTTP call
              const { DatasetAnalyzer } = await import("@/backend/services/datasetAnalyzer");
              const analyzer = new DatasetAnalyzer();
              
              let datasetResultData: any = null;
              
              if (params.datasetType === "market") {
                const insights = await analyzer.getMarketInsights(params.product);
                
                // If no insights found in market dataset, try commodity price dataset
                if (insights.length === 0 && params.product) {
                  try {
                    const commodityInsights = await analyzer.getCommodityPriceInsights(params.product);
                    if (commodityInsights.length > 0) {
                      // Convert commodity insights to market insights format
                      const convertedInsights = commodityInsights.map(ci => ({
                        product: ci.commodity,
                        avgPrice: ci.avgModalPrice,
                        priceRange: ci.priceRange,
                        recommendation: ci.recommendation,
                        states: ci.states,
                        districts: ci.districts,
                        markets: ci.markets,
                        varieties: ci.varieties,
                        totalRecords: ci.totalRecords,
                      }));
                      datasetResultData = { insights: convertedInsights, type: "market", source: "commodity-prices" };
                    } else {
                      datasetResultData = { insights: [], type: "market" };
                    }
                  } catch (error) {
                    console.error("Commodity price query error:", error);
                    datasetResultData = { insights: [], type: "market" };
                  }
                } else {
                  datasetResultData = { insights, type: "market", source: "market-researcher" };
                }
              } else if (params.datasetType === "farmer") {
                const insights = await analyzer.getFarmerInsights(params.crop);
                datasetResultData = { insights, type: "farmer" };
              } else if (params.datasetType === "crop-recommendations") {
                // Extract parameters from query for crop recommendations
                const phMatch = message.match(/ph[:\s]+([\d.]+)/i);
                const tempMatch = message.match(/temp[erature]*[:\s]+([\d.]+)[\s-]+([\d.]+)/i);
                const precipMatch = message.match(/precipitation|rainfall[:\s]+([\d.]+)/i);
                
                const recommendations = await analyzer.getCropRecommendations({
                  ph: phMatch ? parseFloat(phMatch[1]) : undefined,
                  temperature: tempMatch ? { min: parseFloat(tempMatch[1]), max: parseFloat(tempMatch[2]) } : undefined,
                  precipitation: precipMatch ? parseFloat(precipMatch[1]) : undefined,
                });
                datasetResultData = { recommendations, type: "crop-recommendations" };
              } else {
                const marketInsights = await analyzer.getMarketInsights();
                const farmerInsights = await analyzer.getFarmerInsights();
                const availableCrops = await analyzer.getAvailableCrops();
                datasetResultData = { market: marketInsights, farmer: farmerInsights, availableCrops };
              }
              
              if (datasetResultData) {
                datasetResult = datasetResultData;
                
                // If market insights are empty, try to extract product name and search commodity prices
                if (datasetResultData.type === "market" && 
                    (!datasetResultData.insights || datasetResultData.insights.length === 0)) {
                  // Extract product name from message
                  const productKeywords = ['potato', 'rice', 'wheat', 'corn', 'soybean', 'cotton', 'tomato', 
                    'onion', 'chilli', 'pepper', 'sugar', 'pulses', 'lentil', 'gram', 'mustard', 'groundnut'];
                  const messageLower = message.toLowerCase();
                  const foundProduct = productKeywords.find(keyword => messageLower.includes(keyword));
                  
                  if (foundProduct) {
                    try {
                      const commodityInsights = await analyzer.getCommodityPriceInsights(foundProduct);
                      if (commodityInsights.length > 0) {
                        const convertedInsights = commodityInsights.map(ci => ({
                          product: ci.commodity,
                          avgPrice: ci.avgModalPrice,
                          priceRange: ci.priceRange,
                          recommendation: ci.recommendation,
                          states: ci.states,
                          districts: ci.districts,
                          markets: ci.markets,
                          varieties: ci.varieties,
                          totalRecords: ci.totalRecords,
                        }));
                        datasetResult = { insights: convertedInsights, type: "market", source: "commodity-prices" };
                        datasetResultData = datasetResult;
                      }
                    } catch (error) {
                      console.error("Fallback commodity price query error:", error);
                    }
                  }
                }
                
                // Enhance AI message with dataset insights
                const enhancedMessages = [
                  ...messages,
                  {
                    role: "assistant",
                    content: aiMessage,
                  },
                  {
                    role: "user",
                    content: `Here is the dataset result: ${JSON.stringify(datasetResult)}. Please incorporate this information into your response and provide specific insights based on the data. If the insights show price data, provide the actual prices and price ranges.`,
                  },
                ];

                const enhancedResponse = await fetch("https://api.openai.com/v1/chat/completions", {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${OPENAI_API_KEY}`,
                  },
                  body: JSON.stringify({
                    model: "gpt-4o-mini",
                    messages: enhancedMessages,
                    temperature: validLanguage === "te" ? 0.5 : 0.7,
                    max_tokens: 1000,
                    ...(validLanguage === "te" && {
                      top_p: 0.9,
                      frequency_penalty: 0.3,
                      presence_penalty: 0.3,
                    }),
                  }),
                });

                if (enhancedResponse.ok) {
                  const enhancedData = await enhancedResponse.json();
                  aiMessage = enhancedData.choices[0]?.message?.content || aiMessage;
                }
              }
            } catch (datasetError) {
              console.error("Dataset query error:", datasetError);
              // Continue with original message if dataset query fails
            }
          }
        }
      } catch (functionError) {
        console.error("Function calling error for datasets:", functionError);
        // Continue with normal response
      }
    }

    // Handle weather data fetching if needed
    let weatherResult = null;
    
    if (needsWeather && farmContext?.location?.lat && farmContext?.location?.lng) {
      // Make a function call to determine what weather data is needed
      try {
        const functionCallResponse = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${OPENAI_API_KEY}`,
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            messages: [
              {
                role: "system",
                content: `You are a helpful assistant that determines when to fetch weather data. Use the get_weather_data function when the user asks about weather, rainfall, temperature, forecast, or current conditions. Always use the farm's location coordinates.`,
              },
              {
                role: "user",
                content: message,
              },
            ],
            functions: datasetFunctions,
            function_call: "auto",
            temperature: 0.3,
          }),
        });

        if (functionCallResponse.ok) {
          const functionData = await functionCallResponse.json();
          const functionCall = functionData.choices[0]?.message?.function_call;

          if (functionCall && functionCall.name === "get_weather_data") {
            const params = JSON.parse(functionCall.arguments);
            
            // Fetch weather data from API
            try {
              const lat = params.lat || farmContext.location.lat;
              const lng = params.lng || farmContext.location.lng;
              const days = params.days || 7;
              const type = params.type || "both";
              
              let currentWeather = null;
              let forecast = null;
              
              // Fetch current weather if needed
              if (type === "current" || type === "both") {
                try {
                  const { fetchCurrentWeather } = await import("@/app/api/weather/current/route");
                  currentWeather = await fetchCurrentWeather(lat, lng);
                } catch (error) {
                  console.error("Current weather fetch error:", error);
                }
              }
              
              // Fetch forecast if needed
              if (type === "forecast" || type === "both") {
                try {
                  const { fetchRealTimeWeather } = await import("@/app/api/weather/forecast/route");
                  forecast = await fetchRealTimeWeather(lat, lng, days);
                } catch (error) {
                  console.error("Forecast fetch error:", error);
                }
              }
              
              if (currentWeather || forecast) {
                weatherResult = {
                  current: currentWeather,
                  forecast: forecast,
                  location: { lat, lng },
                };
                
                // Enhance AI message with weather data
                const weatherSummary = {
                  current: currentWeather ? {
                    date: currentWeather.date,
                    temperature: currentWeather.temperature,
                    rainfall: currentWeather.rainfall,
                    humidity: currentWeather.humidity,
                    windSpeed: currentWeather.windSpeed,
                  } : null,
                  forecast: forecast ? forecast.map((f: any) => ({
                    date: f.date,
                    temperature: f.temperature,
                    rainfall: f.rainfall,
                    humidity: f.humidity,
                    windSpeed: f.windSpeed,
                  })) : null,
                };
                
                const enhancedMessages = [
                  ...messages,
                  {
                    role: "assistant",
                    content: aiMessage,
                  },
                  {
                    role: "user",
                    content: `Here is the real-time weather data for the farm location (${lat}, ${lng}): ${JSON.stringify(weatherSummary)}. Please provide specific, accurate information about the current weather and forecast based on this actual data. Do NOT say you don't have access to weather data - you have it right here.`,
                  },
                ];

                const enhancedResponse = await fetch("https://api.openai.com/v1/chat/completions", {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${OPENAI_API_KEY}`,
                  },
                  body: JSON.stringify({
                    model: "gpt-4o-mini",
                    messages: enhancedMessages,
                    temperature: validLanguage === "te" ? 0.5 : 0.7,
                    max_tokens: 1000,
                    ...(validLanguage === "te" && {
                      top_p: 0.9,
                      frequency_penalty: 0.3,
                      presence_penalty: 0.3,
                    }),
                  }),
                });

                if (enhancedResponse.ok) {
                  const enhancedData = await enhancedResponse.json();
                  aiMessage = enhancedData.choices[0]?.message?.content || aiMessage;
                }
              }
            } catch (weatherError) {
              console.error("Weather fetch error:", weatherError);
              // Continue with original message if weather fetch fails
            }
          }
        }
      } catch (functionError) {
        console.error("Function calling error for weather:", functionError);
        // Continue with normal response
      }
    }


    // Check if the response contains update intent
    // Look for patterns like "update", "change", "set", etc. in combination with farm fields
    const updatePatterns = {
      name: /(?:update|change|set|modify).*?(?:farm name|name).*?to (.+?)(?:\.|$)/i,
      crop: /(?:update|change|set|modify).*?(?:crop).*?to (.+?)(?:\.|$)/i,
      area: /(?:update|change|set|modify).*?(?:area).*?to ([\d.]+)/i,
      plantingDate: /(?:update|change|set|modify).*?(?:planting date|sowing date|planted).*?to (\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{4}|\d{1,2}-\d{1,2}-\d{4})/i,
      soilType: /(?:update|change|set|modify).*?(?:soil type|soil).*?to (Sandy|Loamy|Clay)/i,
    };

    // Use OpenAI function calling to detect and extract update intents
    // Add function calling capability
    const updateFunctions = [
      {
        name: "update_farm_data",
        description: "Update farm information when the user requests changes to farm details",
        parameters: {
          type: "object",
          properties: {
            name: { type: "string", description: "New farm name" },
            crop: { type: "string", description: "New crop type (e.g., Rice, Wheat, Tomato, Cotton, Corn)" },
            area: { type: "number", description: "New area in hectares" },
            plantingDate: { type: "string", description: "New planting date in YYYY-MM-DD format" },
            soilType: { type: "string", enum: ["Sandy", "Loamy", "Clay", "Unknown"], description: "New soil type" },
          },
        },
      },
    ];

    // Re-request with function calling if we detect potential update intent
    // Use the same userMessageLower variable defined above
    const hasUpdateIntent = 
      userMessageLower.includes("update") ||
      userMessageLower.includes("change") ||
      userMessageLower.includes("set") ||
      userMessageLower.includes("modify") ||
      userMessageLower.includes("edit") ||
      userMessageLower.includes("మార్చ") || // Telugu: change
      userMessageLower.includes("నవీకరించ") || // Telugu: update
      userMessageLower.includes("సెట్") || // Telugu: set
      userMessageLower.includes("మార్చండి") || // Telugu: change (formal)
      userMessageLower.includes("बदल") || // Hindi: change
      userMessageLower.includes("अपडेट") || // Hindi: update
      userMessageLower.includes("सेट"); // Hindi: set

    let updateAction = null;

    if (hasUpdateIntent && farmContext) {
      // Make a second call with function calling to extract structured update data
      try {
        const functionCallResponse = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${OPENAI_API_KEY}`,
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            messages: [
              {
                role: "system",
                content: `You are a helpful assistant that detects when users want to update farm data. Extract the update information from the user's message in ${validLanguage === "te" ? "Telugu" : validLanguage === "hi" ? "Hindi" : "English"}.

${validLanguage === "te" 
  ? `Telugu update phrases to recognize:
- "పొలం పేరును [X]గా మార్చండి" → name: "[X]"
- "పంటను [X]గా మార్చండి" → crop: "[X]"
- "విస్తీర్ణం [X] హెక్టార్లకు" → area: [X]
- "నాటడం తేదీ [X]కు" → plantingDate: "[X]"
- "నేల రకం [X]గా" → soilType: "[X]"
- "మార్చండి", "నవీకరించండి", "సెట్ చేయండి" = update/change verbs`
  : validLanguage === "hi"
  ? `Hindi update phrases to recognize:
- "खेत का नाम [X] में बदलें" → name: "[X]"
- "फसल को [X] में बदलें" → crop: "[X]"
- "क्षेत्र [X] हेक्टेयर" → area: [X]
- "बुवाई की तारीख [X]" → plantingDate: "[X]"
- "मिट्टी का प्रकार [X]" → soilType: "[X]"`
  : `Extract update information from English requests.`}

Only use the function if the user explicitly wants to update farm data. Extract the field name and new value from the user's message.`,
              },
              {
                role: "user",
                content: message,
              },
            ],
            functions: updateFunctions,
            function_call: "auto",
            temperature: 0.3,
          }),
        });

        if (functionCallResponse.ok) {
          const functionData = await functionCallResponse.json();
          const functionCall = functionData.choices[0]?.message?.function_call;

          if (functionCall && functionCall.name === "update_farm_data") {
            const updateParams = JSON.parse(functionCall.arguments);
            // Filter out undefined/null values
            const cleanedUpdate: Record<string, any> = {};
            Object.keys(updateParams).forEach((key) => {
              if (updateParams[key] !== undefined && updateParams[key] !== null && updateParams[key] !== "") {
                cleanedUpdate[key] = updateParams[key];
              }
            });

            if (Object.keys(cleanedUpdate).length > 0) {
              updateAction = cleanedUpdate;
            }
          }
        }
      } catch (error) {
        console.error("Function calling error:", error);
        // Continue with normal response if function calling fails
      }
    }

    return NextResponse.json({
      message: aiMessage,
      usage: data.usage,
      updateAction, // Include update action if detected
      datasetResult, // Include dataset insights if queried
      webSearchResult, // Include web search results if queried
      weatherResult, // Include weather data if fetched
    });
  } catch (error: any) {
    console.error("Chat API error:", error);
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    );
  }
}
