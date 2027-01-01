const dotenv = require("dotenv");
dotenv.config({ path: ".env.local" });
dotenv.config();

const { GoogleGenerativeAI } = require("@google/generative-ai");

async function test() {
  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "").trim();

  if (!apiKey) {
    console.error("Missing GEMINI_API_KEY (or GOOGLE_API_KEY). Add it to .env.local.");
    process.exit(1);
  }

  const genAI = new GoogleGenerativeAI(apiKey);

  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const result = await model.generateContent("Hello from SOLET");
    console.log("Success with gemini-2.5-flash:", result.response.text());
  } catch (err) {
    console.error("Error with gemini-2.5-flash:", err.message);
    process.exitCode = 1;
  }
}

test();
